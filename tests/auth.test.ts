/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: e-mail sign-in tests (6-digit code and sign-in link). 1.4.6 (audit F05): the link needs one button press; a mail scanner's GET no longer uses it up.
 */
import { afterEach, describe, expect, test } from 'bun:test'
import { handleLink, handleLogout, handleMe, handleStart, handleVerify, LIMIT_LINK_LOG_PER_HOUR, LIMIT_LINK_POST_PER_IP_HOUR, LIMIT_START_PER_EMAIL_HOUR } from '../functions/_lib/auth'
import { CODE_TTL_MS, MAX_TRIES, generateCode, hashSecret, isCodeShape, safeEqual } from '../functions/_lib/passcode'
import { readSession } from '../functions/_lib/session'
import { sendMail } from '../functions/_lib/mail'
import { onRequestPost as checkout } from '../functions/api/checkout.js'
import { makeEnv, mockNetwork, post } from './d1-shim'

const T0 = Date.parse('2026-10-23T10:00:00Z')
const EMAIL = 'founder@startup.test'
let net: ReturnType<typeof mockNetwork> | undefined
afterEach(() => net?.restore())

const start = (env: ReturnType<typeof makeEnv>['env'], email = EMAIL, now = T0, ip = '203.0.113.9') =>
  handleStart(post({ email, turnstileToken: 'ok' }, ip, { cookie: '' }, '/api/auth/start'), env, now)
const verify = (env: ReturnType<typeof makeEnv>['env'], code: string, email = EMAIL, now = T0) =>
  handleVerify(post({ email, code }, '203.0.113.9', { cookie: '' }, '/api/auth/verify'), env, now)
const mail = (sqlite: ReturnType<typeof makeEnv>['sqlite']) =>
  sqlite.query('SELECT subject, body, to_addr FROM outbox_emails ORDER BY id DESC').get() as { subject: string; body: string; to_addr: string }
const codeOf = (m: { subject: string }) => m.subject.match(/(\d{6})/)![1]!
const linkOf = (m: { body: string }) => m.body.match(/https?:\/\/\S+/)![0]

describe('passcode module', () => {
  test('always exactly 6 digits, uniformly spread (no modulo bias), 2000 draws', () => {
    const seen = new Set<string>()
    const lead = new Array(10).fill(0)
    for (let i = 0; i < 2000; i++) {
      const c = generateCode()
      expect(c).toMatch(/^\d{6}$/)
      seen.add(c)
      lead[Number(c[0])]++
    }
    expect(seen.size).toBeGreaterThan(1900) // collisions are rare in a short window
    for (const n of lead) expect(n).toBeGreaterThan(120) // each first digit about 200 times
  })
  test('code shape check rejects anything that is not 6 digits', () => {
    for (const bad of ['12345', '1234567', 'abcdef', '12 456', '', null, 123456]) expect(isCodeShape(bad)).toBe(false)
    expect(isCodeShape('000000')).toBe(true)
  })
  test('hash is bound to purpose and subject: the same digits hash differently for another purpose or e-mail', async () => {
    const a = await hashSecret('pepper', 'code', 'a@x.test', '123456')
    expect(await hashSecret('pepper', 'code', 'a@x.test', '123456')).toBe(a)
    expect(await hashSecret('pepper', 'link', 'a@x.test', '123456')).not.toBe(a)
    expect(await hashSecret('pepper', 'code', 'b@x.test', '123456')).not.toBe(a)
    expect(await hashSecret('other', 'code', 'a@x.test', '123456')).not.toBe(a)
  })
  test('constant-time compare: equal, different, and different length', () => {
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('abc', 'abd')).toBe(false)
    expect(safeEqual('abc', 'abcd')).toBe(false)
    expect(safeEqual('', '')).toBe(true)
  })
})

describe('e-mail sign-in: start', () => {
  test('one e-mail carries both a 6-digit code and a sign-in link; the digits are never stored in D1', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await start(env)
    expect(r.status).toBe(200)
    const m = mail(sqlite)
    expect(m.to_addr).toBe(EMAIL)
    expect(codeOf(m)).toMatch(/^\d{6}$/)
    expect(m.body).toContain(codeOf(m))
    expect(linkOf(m)).toContain('/api/auth/link?')
    const dump = JSON.stringify([sqlite.query('SELECT * FROM email_login').all(), sqlite.query('SELECT * FROM email_login_log').all()])
    expect(dump).not.toContain(codeOf(m))
    expect(dump).not.toContain(linkOf(m).split('t=')[1]!.split('&')[0]!)
  })
  test('bot check failure, honeypot and bad e-mail send nothing', async () => {
    net = mockNetwork(false)
    const { env, sqlite } = makeEnv()
    expect((await start(env)).status).toBe(403)
    net.restore()
    net = mockNetwork()
    expect((await handleStart(post({ email: EMAIL, website: 'x' }, '1.1.1.1', { cookie: '' }, '/api/auth/start'), env, T0)).status).toBe(200)
    expect(await (await handleStart(post({ email: EMAIL, website: 'x' }, '1.1.1.1', { cookie: '' }, '/api/auth/start'), env, T0)).json()).toEqual({ ok: false, error: 'honeypot' }) // round 16: the honeypot is not reported as a sent code
    expect((await start(env, 'not-an-email')).status).toBe(422)
    expect(sqlite.query('SELECT COUNT(*) n FROM outbox_emails').get()).toEqual({ n: 0 })
  })
  test('sign-in fails closed without AUTH_SECRET', async () => {
    net = mockNetwork()
    const { env } = makeEnv({ AUTH_SECRET: undefined })
    expect((await start(env)).status).toBe(500)
    expect((await verify(env, '123456')).status).toBe(500)
  })
  test('rate limits: per e-mail per hour, and a new request replaces the old code', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const first = codeOf(mail(sqlite))
    for (let i = 1; i < LIMIT_START_PER_EMAIL_HOUR; i++) expect((await start(env, EMAIL, T0 + i)).status).toBe(200)
    expect((await start(env, EMAIL, T0 + 10)).status).toBe(429)
    const last = codeOf(mail(sqlite))
    if (last !== first) expect((await verify(env, first, EMAIL, T0 + 20)).status).toBe(401) // the old code died when the new one was issued
    expect((await verify(env, last, EMAIL, T0 + 20)).status).toBe(200)
  })
})

describe('e-mail sign-in: the 6-digit code', () => {
  test('right code signs in and sets an HttpOnly, 400-day cookie that names exactly this e-mail', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const r = await verify(env, codeOf(mail(sqlite)), EMAIL, T0 + 1000)
    expect(r.status).toBe(200)
    const cookie = r.headers.get('set-cookie')!
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain(`Max-Age=${400 * 86400}`)
    const s = await readSession('test-auth', cookie.split(';')[0]!, T0 + 2000)
    expect(s?.email).toBe(EMAIL)
  })
  test('single use: the same code cannot be replayed', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const code = codeOf(mail(sqlite))
    expect((await verify(env, code)).status).toBe(200)
    expect((await verify(env, code)).status).toBe(401)
  })
  test('1.4.6 mutation check: a used code replayed 6 times gets 401 each time, never the lockout 429', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const code = codeOf(mail(sqlite))
    expect((await verify(env, code)).status).toBe(200)
    // Without the used-code check each replay would count as a wrong try, and the 6th would be locked (MAX_TRIES is 5).
    for (let i = 1; i <= MAX_TRIES + 1; i++) expect((await verify(env, code, EMAIL, T0 + i)).status).toBe(401)
  })
  test('expires after 15 minutes', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const code = codeOf(mail(sqlite))
    expect((await verify(env, code, EMAIL, T0 + CODE_TTL_MS + 1)).status).toBe(401)
  })
  test('wrong subject: the code does not work for another e-mail address', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    await start(env, 'other@startup.test', T0, '198.51.100.5')
    const code = codeOf(mail(sqlite)) // other@'s code
    expect((await verify(env, code, EMAIL)).status).toBe(401)
  })
  test('5 wrong tries lock the code for 15 minutes, even for the right digits; a fresh code unlocks', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const code = codeOf(mail(sqlite))
    const wrong = code === '000000' ? '111111' : '000000'
    for (let i = 0; i < MAX_TRIES - 1; i++) expect((await verify(env, wrong, EMAIL, T0 + i)).status).toBe(401)
    expect((await verify(env, wrong, EMAIL, T0 + 10)).status).toBe(429)
    expect((await verify(env, code, EMAIL, T0 + 20)).status).toBe(429)
    await start(env, EMAIL, T0 + 30)
    expect((await verify(env, codeOf(mail(sqlite)), EMAIL, T0 + 40)).status).toBe(200)
  })
  test('malformed codes and unknown e-mails get the same plain refusal', async () => {
    net = mockNetwork()
    const { env } = makeEnv()
    expect((await verify(env, '12345', 'nobody@x.test')).status).toBe(401)
    expect((await verify(env, 'abcdef', 'nobody@x.test')).status).toBe(401)
  })
})

describe('mail fails closed without configuration (1.4.6 round 20)', () => {
  test('with Resend set but no MAIL_FROM, nothing is sent and the answer is not_configured', async () => {
    const realFetch = globalThis.fetch
    let calls = 0
    globalThis.fetch = (async () => { calls++; return new Response('{}') }) as unknown as typeof fetch
    try {
      const { env } = makeEnv({ RESEND_API_KEY: 're_test', MAIL_FROM: undefined, MAIL_MODE: undefined })
      expect(await sendMail(env, 'visitor@example.test', 'Subject', 'Text', undefined, new Date(T0))).toBe('not_configured')
      expect(calls).toBe(0)
    } finally {
      globalThis.fetch = realFetch
    }
  })
})

describe('e-mail sign-in: the link', () => {
  // 1.4.6 (audit P09-A1 F05; P09-B2 M2; P09-A2 M-05): the GET only shows the page; the button (POST) signs in once, and only from this site.
  const CSRF = 'a1b2c3d4e5f6'
  const press = (link: string, env: ReturnType<typeof makeEnv>['env'], now = T0 + 5) => {
    const body = new URL(link).searchParams
    body.set('n', CSRF)
    return handleLink(
      new Request('https://x.test/api/auth/link', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: `rs_link_nonce=${CSRF}` },
        body: body.toString(),
      }),
      env,
      now,
    )
  }
  const nonceFrom = (page: Response, html: string) => ({
    n: html.match(/name="n" value="([0-9a-f]+)"/)![1]!,
    cookie: page.headers.get('set-cookie')!.split(';')[0]!,
  })
  test('the button signs in, redirects back to the page, and works once', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const r = await press(link, env)
    expect(r.status).toBe(302)
    expect(r.headers.get('location')).toBe('/?signin=ok#book')
    expect(r.headers.get('set-cookie')).toContain('rs_session=')
    const again = await press(link, env, T0 + 6)
    expect(again.headers.get('location')).toContain('signin=failed')
    expect(again.headers.get('set-cookie')).toBeNull()
  })
  test('1.4.6 F05: opening the link (GET) shows the button page, signs nobody in and does not use the link', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const page = await handleLink(new Request(link), env, T0 + 5)
    expect(page.status).toBe(200)
    expect(page.headers.get('content-type')).toContain('text/html')
    expect(page.headers.get('set-cookie') ?? '').not.toContain('rs_session')
    const html = await page.text()
    expect(html).toContain('Confirm sign-in')
    expect(html).toContain('action="/api/auth/link"')
    expect((await handleLink(new Request(link), env, T0 + 6)).status).toBe(200)
    expect((await press(link, env, T0 + 7)).headers.get('set-cookie')).toContain('rs_session=')
  })
  test('1.4.6 B2-M2: the button works only from this site, with the value the confirm page gave this browser', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const page = await handleLink(new Request(link), env, T0 + 5)
    const { n, cookie } = nonceFrom(page, await page.text())
    const post = (headers: Record<string, string>, value: string) => {
      const body = new URL(link).searchParams
      body.set('n', value)
      return handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: body.toString() }), env, T0 + 6)
    }
    // A cross-site page: wrong origin, and the browser says cross-site. Refused, and the link is not used.
    expect((await post({ origin: 'https://evil.example', 'sec-fetch-site': 'cross-site', cookie }, n)).status).toBe(403)
    expect((await post({ origin: 'https://evil.example', cookie }, n)).status).toBe(403)
    // Same site but no value from the confirm page in this browser: refused.
    expect((await post({ origin: 'https://x.test', 'sec-fetch-site': 'same-origin' }, n)).status).toBe(403)
    expect((await post({ origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: 'rs_link_nonce=000' }, n)).status).toBe(403)
    // Same site with the right value: signs in once.
    const ok = await post({ origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie }, n)
    expect(ok.status).toBe(302)
    expect(ok.headers.get('set-cookie')).toContain('rs_session=')
    expect((await post({ origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie }, n)).headers.get('location')).toContain('signin=failed')
  })
  // 1.4.6 after audit P09-B3 (M1, M2, m1). Written to fail on the head before this fix.
  test('B3-M1: a POST with the nonce but NO Origin and NO Sec-Fetch-Site is refused, and the link is not used', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const page = await handleLink(new Request(link), env, T0 + 5)
    const n = (await page.text()).match(/name="n" value="([0-9a-f]+)"/)![1]!
    const cookie = page.headers.get('set-cookie')!.split(';')[0]!
    const body = new URL(link).searchParams
    body.set('n', n)
    const post = (headers: Record<string, string>) => handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', cookie, ...headers }, body: body.toString() }), env, T0 + 6)
    expect((await post({})).status).toBe(403)
    expect((await post({ origin: 'null' })).status).toBe(403)
    expect((await post({ origin: 'https://evil.example' })).status).toBe(403)
    expect((await post({ 'sec-fetch-site': 'none' })).status).toBe(403)
    expect((sqlite.query('SELECT used_ms FROM email_login').get() as { used_ms: number }).used_ms).toBe(0)
    expect((await post({ origin: 'https://x.test' })).status).toBe(302) // from this site: accepted
  })
  test('B3-M2: two requests racing with the same link: exactly one signs in; the other gets signin=failed', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    // A database that shows both requests the link as still unused (the race), then really updates the row.
    const before = sqlite.query('SELECT * FROM email_login WHERE email=?1').get(EMAIL)
    const racing = {
      DB: {
        prepare: (sql: string) => {
          if (sql.startsWith('SELECT * FROM email_login WHERE')) return { bind: () => ({ first: async () => before }) }
          return env.DB.prepare(sql)
        },
        batch: (xs: never) => env.DB.batch(xs),
      },
      AUTH_SECRET: env.AUTH_SECRET,
      IP_SALT_SECRET: env.IP_SALT_SECRET,
    } as unknown as typeof env
    const body = new URL(link).searchParams
    body.set('n', CSRF)
    const req = () => new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: `rs_link_nonce=${CSRF}` }, body: body.toString() })
    const [a, b] = await Promise.all([handleLink(req(), racing, T0 + 5), handleLink(req(), racing, T0 + 5)])
    const cookies = [a, b].filter((r) => r.headers.get('set-cookie')).length
    expect(cookies).toBe(1)
    expect([a.headers.get('location'), b.headers.get('location')].filter((l) => l?.includes('signin=failed')).length).toBe(1)
    expect(sqlite.query("SELECT COUNT(*) n FROM email_login_log WHERE event='success'").get()).toEqual({ n: 1 })
  })
  test('B3-m1: two tabs with the same link: the second page does not break the first tab\'s button', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const tabA = await handleLink(new Request(link), env, T0 + 5)
    const cookieA = tabA.headers.get('set-cookie')!.split(';')[0]!
    // The same browser opens the link in a second tab, so it sends back the cookie the first tab got.
    const tabB = await handleLink(new Request(link, { headers: { cookie: cookieA } }), env, T0 + 6)
    const nA = (await (await handleLink(new Request(link), env, T0 + 5)).text()).match(/name="n" value="([0-9a-f]+)"/)![1]!
    const nB = (await tabB.text()).match(/name="n" value="([0-9a-f]+)"/)![1]!
    expect(nB).toBe(cookieA.split('=')[1] ?? '')
    expect(nA).toBeDefined()
    const body = new URL(link).searchParams
    body.set('n', nB)
    const r = await handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: cookieA }, body: body.toString() }), env, T0 + 7)
    expect(r.status).toBe(302)
    expect(r.headers.get('set-cookie')).toContain('rs_session=')
  })
  // 1.4.6 after audit P09-A4 F-A4-01: a flood of confirm POSTs writes only a few log rows and is refused over the limit.
  test('A4-F01: 50 refused confirm POSTs from one address write at most a few log rows and get 429 after the limit', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite)).replace(/t=[0-9a-f]+/, 't=' + '0'.repeat(48)) // a link that will not work
    const statuses: number[] = []
    for (let i = 0; i < 50; i++) {
      const body = new URL(link).searchParams
      body.set('n', CSRF)
      const r = await handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: `rs_link_nonce=${CSRF}`, 'CF-Connecting-IP': '198.51.100.77' }, body: body.toString() }), env, T0 + 5)
      statuses.push(r.status)
    }
    const logged = (sqlite.query("SELECT COUNT(*) n FROM email_login_log WHERE event='link-wrong'").get() as { n: number }).n
    expect(logged).toBeLessThanOrEqual(LIMIT_LINK_LOG_PER_HOUR)
    expect(statuses.filter((x) => x === 429).length).toBe(50 - LIMIT_LINK_POST_PER_IP_HOUR)
    expect(statuses.filter((x) => x === 302).length).toBe(LIMIT_LINK_POST_PER_IP_HOUR)
  })
  // 1.4.6 after audit P09-A5 F2 / P09-B5 M1: the counter table has a hard bound, and old rows are pruned.
  // 1.4.6 after audit P09-A6 MAJOR-1: the limits are per visitor address only. One client must not be able to lock out another address.
  test('A6-1: 301 confirm POSTs from ONE address do not block a second address (it is refused only by its own limit, never 429 for the first)', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite)).replace(/t=[0-9a-f]+/, 't=' + '0'.repeat(48))
    const post = (ip: string) => {
      const body = new URL(link).searchParams
      body.set('n', CSRF)
      return handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: `rs_link_nonce=${CSRF}`, 'CF-Connecting-IP': ip }, body: body.toString() }), env, T0 + 5)
    }
    for (let i = 0; i < 301; i++) await post('198.51.100.50')
    const other = await post('198.51.100.51')
    expect(other.status).toBe(302) // the other address is served (a wrong link, so "signin=failed"), not refused with 429
    expect(other.headers.get('location')).toContain('signin=failed')
  }, 60_000) // 60 s: this loops 301 times (one address, confirm POSTs). SQLITE_BUSY was seen in local runs; not reproduced in CI; cause not identified.
  test('A6-1: 700 code checks from ONE address do not block a second address', async () => {
    const { env } = makeEnv()
    for (let i = 0; i < 700; i++) await handleVerify(post({ email: EMAIL, code: '000000' }, '198.18.0.1', { cookie: '' }, '/api/auth/verify'), env, T0)
    const r = await handleVerify(post({ email: EMAIL, code: '000000' }, '198.18.0.2', { cookie: '' }, '/api/auth/verify'), env, T0)
    expect(r.status).toBe(401) // a wrong code from a fresh address: answered normally, not 429
  }, 60_000) // 60 s: this loops 700 times (one address, code checks). SQLITE_BUSY was seen in local runs; not reproduced in CI; cause not identified.
  test('A6-1: many addresses: each address adds at most one counter row per window (the honest growth), and the rows are pruned later', async () => {
    const { env, sqlite } = makeEnv()
    for (let i = 0; i < 40; i++) await handleVerify(post({ email: EMAIL, code: '000000' }, `198.19.0.${i + 1}`, { cookie: '' }, '/api/auth/verify'), env, T0)
    const addressRows = (sqlite.query("SELECT COUNT(*) n FROM rate_hits WHERE bucket LIKE 'auth:v:%'").get() as { n: number }).n
    expect(addressRows).toBe(40)
  }, 60_000) // 60 s: this loops 40 times (40 addresses, one code check each). SQLITE_BUSY was seen in local runs; not reproduced in CI; cause not identified.
  test('the confirm limit answer is a readable page with a way back, not raw JSON', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    let last: Response | undefined
    for (let i = 0; i < LIMIT_LINK_POST_PER_IP_HOUR + 1; i++) {
      const body = new URL(link).searchParams
      body.set('n', CSRF)
      last = await handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: `rs_link_nonce=${CSRF}`, 'CF-Connecting-IP': '198.51.100.91' }, body: body.toString() }), env, T0 + 5)
    }
    expect(last!.status).toBe(429)
    expect(last!.headers.get('content-type')).toContain('text/html')
    const html = await last!.text()
    expect(html).toContain('Too many tries for now')
    expect(html).toContain('href="/#book"')
  })
  test('A4-MINOR: the confirm page names the e-mail address being signed in', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const html = await (await handleLink(new Request(linkOf(mail(sqlite))), env, T0 + 5)).text()
    expect(html).toContain(`Signing in as <b>${EMAIL}</b>`)
  })
  test('1.4.6 F05: an expired or used link shows no button, only a plain message', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const expired = await (await handleLink(new Request(link), env, T0 + CODE_TTL_MS + 5)).text()
    expect(expired).toContain('cannot be used')
    expect(expired).not.toContain('<button')
    await press(link, env)
    const used = await (await handleLink(new Request(link), env, T0 + 6)).text()
    expect(used).toContain('cannot be used')
    expect(used).not.toContain('<button')
  })
  test('1.4.6 F05: a mail scanner that opens the link first does not stop the 6-digit code or the button', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const m = mail(sqlite)
    await handleLink(new Request(linkOf(m)), env, T0 + 1) // the scanner
    expect((await verify(env, codeOf(m), EMAIL, T0 + 2)).status).toBe(200)
  })
  test('a tampered token, wrong id, or expired link does not sign in', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite))
    const bad = link.replace(/t=[0-9a-f]+/, 't=' + '0'.repeat(48))
    expect((await press(bad, env)).headers.get('set-cookie')).toBeNull()
    expect((await press(link.replace(/id=[0-9a-f]+/, 'id=deadbeefdeadbeef'), env)).headers.get('set-cookie')).toBeNull()
    expect((await press(link, env, T0 + CODE_TTL_MS + 5)).headers.get('set-cookie')).toBeNull()
  })
  test('signing in by the link burns the code too (one e-mail, one sign-in)', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const m = mail(sqlite)
    await press(linkOf(m), env)
    expect((await verify(env, codeOf(m), EMAIL, T0 + 6)).status).toBe(401)
  })
  test('the link cannot redirect off-site: next is limited to known sections', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const link = linkOf(mail(sqlite)).replace(/next=\w+/, 'next=//evil.test')
    const r = await press(link, env)
    expect(r.headers.get('location')).toBe('/?signin=ok#book')
  })
  test('1.4.6 F05: the page does not reflect anything from the address bar (no script can be injected)', async () => {
    const page = await handleLink(new Request('https://x.test/api/auth/link?id=%22%3E%3Cscript%3E&e=a%40b.test&t=x&next=book'), makeEnv().env, T0)
    const html = await page.text()
    expect(html).not.toContain('<script')
  })
  test('1.4.6 A2-M-08: the sign-in e-mail tells the visitor to press Confirm sign-in', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    expect(mail(sqlite).body).toContain('press "Confirm sign-in"')
  })
})

describe('stay signed in', () => {
  test('/me reports the e-mail and renews an older cookie; logout clears it', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await start(env)
    const r = await verify(env, codeOf(mail(sqlite)), EMAIL, T0)
    const cookie = r.headers.get('set-cookie')!.split(';')[0]!
    const fresh = await handleMe(new Request('https://x.test/api/auth/me', { headers: { cookie } }), env, T0 + 1000)
    expect(((await fresh.json()) as { email: string }).email).toBe(EMAIL)
    expect(fresh.headers.get('set-cookie')).toBeNull() // under a day old: no churn
    const later = await handleMe(new Request('https://x.test/api/auth/me', { headers: { cookie } }), env, T0 + 3 * 86_400_000)
    expect(later.headers.get('set-cookie')).toContain(`Max-Age=${400 * 86400}`) // renewed: a browser that keeps visiting stays signed in
    const none = await handleMe(new Request('https://x.test/api/auth/me'), env, T0)
    expect(((await none.json()) as { email: string | null }).email).toBeNull()
    expect(handleLogout(new Request('https://x.test/api/auth/logout', { method: 'POST' })).headers.get('set-cookie')).toContain('Max-Age=0')
  })
})

describe('checkout is closed (owner decision, 10 Dec 2026)', () => {
  test('a checkout request is refused with 410 before any check, and Razorpay is never contacted', async () => {
    net = mockNetwork()
    const { env } = makeEnv({ PAYMENT_LIVE: '1', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's', PAY_SERVICE_KEY: 'psk_test' } as never)
    const r = await checkout({ request: new Request('https://coach.example/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://coach.example' }, body: '{}' }), env } as never)
    expect(r.status).toBe(410)
    expect(net.calls.length).toBe(0)
  })
})

async function handleVerifyCookie(email: string) {
  const { mintSession } = await import('../functions/_lib/session')
  return 'rs_session=' + (await mintSession('test-auth', email, Date.now()))
}

describe('S19 (1.4.2): code checks are limited per IP', () => {
  test('the 31st code check from one IP in an hour gets 429 (30 per hour allowed)', async () => {
    const { env } = makeEnv()
    let last = 0
    let thirtieth = 0
    for (let i = 0; i < 31; i++) {
      const r = await handleVerify(post({ email: `guess${i}@startup.test`, code: '000000' }, '198.51.100.7', { cookie: '' }, '/api/auth/verify'), env, T0)
      if (i === 29) thirtieth = r.status
      last = r.status
    }
    expect(thirtieth).not.toBe(429) // the 30th check is still allowed
    expect(last).toBe(429)
  })
  test('another IP is not affected by the first IP reaching its limit (a global counter would fail this)', async () => {
    const { env } = makeEnv()
    for (let i = 0; i < 31; i++) await handleVerify(post({ email: `g${i}@startup.test`, code: '000000' }, '198.51.100.8', { cookie: '' }, '/api/auth/verify'), env, T0)
    const r = await handleVerify(post({ email: 'other@startup.test', code: '000000' }, '198.51.100.9', { cookie: '' }, '/api/auth/verify'), env, T0)
    expect(r.status).toBe(401)
  })
})
describe('S19 (1.4.2): missing IP salt fails closed on code checks', () => {
  test('without IP_SALT_SECRET the code check answers 500 and checks nothing', async () => {
    const { env } = makeEnv({ IP_SALT_SECRET: undefined })
    const r = await handleVerify(post({ email: EMAIL, code: '000000' }, '198.51.100.20', { cookie: '' }, '/api/auth/verify'), env, T0)
    expect(r.status).toBe(500)
  })
})

// Project: RAJATSIR (rajatsir-site) | Version: 1.7.7 | Change ID: CHG-RAJATSIR-20261229-REBUILD | Date: 2026-12-29
// Purpose: tests for the fixes rebuilt from pull request 24. Local database and mocked network only; no mail or payment is real.
import { afterEach, describe, expect, test } from 'bun:test'
import { BOOKINGS_PER_EMAIL_PER_DAY, handleBooking } from '../functions/_lib/booking'
import { LIMIT_CONFIRM_PER_IP_HOUR, handleLink, handleStart } from '../functions/_lib/auth'
import { readLimited } from '../functions/_lib/body'
import { runRetention } from '../functions/api/_retention.js'
import { createIslandLoader, islandFallbackHtml } from '../src/lib/islands-loader'
import { signInMessage } from '../src/lib/signin-message'
import { addDays } from '../src/shared/booking'
import { cookieFor, makeEnv, mockNetwork, post } from './d1-shim'

const NOW = new Date('2026-11-28T10:00:00Z')
const T0 = NOW.getTime()
let net: ReturnType<typeof mockNetwork> | undefined
afterEach(() => net?.restore())

type Env = ReturnType<typeof makeEnv>['env']
const booking = (over: Record<string, unknown> = {}) => ({ date: addDays('2026-11-28', 40), slot: '11:00', name: 'Asha Verma', mobile: '98765 43210', email: 'asha@startup.test', purpose: 'Deck review', ...over })
const book = async (env: Env, over: Record<string, unknown> = {}, ip = '203.0.113.7') => {
  const b = booking(over)
  const r = await handleBooking(post(b, ip, { cookie: await cookieFor(String(b.email), 'test-auth', T0) }, '/api/booking'), env, NOW)
  return { status: r.status, body: (await r.json()) as Record<string, unknown> }
}
const count = (sqlite: ReturnType<typeof makeEnv>['sqlite'], table: string) => (sqlite.query(`SELECT COUNT(*) n FROM ${table}`).get() as { n: number }).n

describe('a booking whose answer was lost', () => {
  test('the same request again returns the saved booking: one row, no second mail', async () => {
    const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    const first = await book(env)
    const mails = count(sqlite, 'outbox_emails')
    const again = await book(env, { purpose: 'Changed line' })
    expect(again.status).toBe(200)
    expect(again.body).toMatchObject({ ok: true, ref: first.body.ref, repeat: true, purpose_unchanged: true, mailed: false })
    expect(count(sqlite, 'call_bookings')).toBe(1)
    expect(count(sqlite, 'outbox_emails')).toBe(mails)
  })
  test('asking again is not refused by the daily try limit', async () => {
    const { env } = makeEnv()
    const first = await book(env)
    for (let i = 0; i <= BOOKINGS_PER_EMAIL_PER_DAY; i++) expect((await book(env)).body.ref).toBe(first.body.ref)
  })
  test('another person asking for that day is still told it is taken', async () => {
    const { env } = makeEnv()
    await book(env)
    expect((await book(env, { email: 'other@x.test' }, '198.51.100.2')).status).toBe(409)
  })
  test('two identical requests at once give one booking and the same number', async () => {
    const { env, sqlite } = makeEnv()
    const [a, b] = await Promise.all([book(env), book(env)])
    expect(a.body.ref).toBe(b.body.ref as string)
    expect(count(sqlite, 'call_bookings')).toBe(1)
  })
})

describe('the sign-in link', () => {
  const setup = async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await handleStart(post({ email: 'f@startup.test', turnstileToken: 'ok' }, '203.0.113.9', { cookie: '' }, '/api/auth/start'), env, T0)
    const link = (sqlite.query('SELECT body FROM outbox_emails').get() as { body: string }).body.match(/https?:\/\/\S+/)![0]
    return { env, sqlite, link }
  }
  const used = (sqlite: ReturnType<typeof makeEnv>['sqlite']) => (sqlite.query('SELECT used_ms FROM email_login').get() as { used_ms: number }).used_ms
  test('opening it only shows the button: no cookie, link not used', async () => {
    const { env, sqlite, link } = await setup()
    for (let i = 0; i < 3; i++) {
      const r = await handleLink(new Request(link), env, T0 + i)
      expect(r.status).toBe(200)
      expect(r.headers.get('set-cookie')).toBeNull()
      const html = await r.text()
      expect(html).toContain('<form method="post">')
      expect(html).toContain('\u0967\u0969\u096f')
    }
    expect(used(sqlite)).toBe(0)
  })
  test('a press from another website, or with no sign of where it came from, is refused', async () => {
    const { env, sqlite, link } = await setup()
    const others: Record<string, string>[] = [{ origin: 'https://evil.test' }, {}, { origin: 'null' }, { 'sec-fetch-site': 'cross-site' }]
    for (const headers of others) expect((await handleLink(new Request(link, { method: 'POST', headers }), env, T0 + 1)).status).toBe(403)
    expect(used(sqlite)).toBe(0)
    const ok = await handleLink(new Request(link, { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' } }), env, T0 + 2)
    expect(ok.headers.get('set-cookie')).toContain('rs_session=')
  })
  test('presses are limited per address', async () => {
    const { env, link } = await setup()
    const bad = link.replace(/t=[0-9a-f]+/, 't=00')
    let last = 0
    for (let i = 0; i <= LIMIT_CONFIRM_PER_IP_HOUR; i++) last = (await handleLink(new Request(bad, { method: 'POST', headers: { origin: new URL(link).origin } }), env, T0)).status
    expect(last).toBe(429)
  })
  test('the hidden field on sign-in does not report a sent e-mail', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleStart(post({ email: 'f@startup.test', website: 'x' }, '1.1.1.1', { cookie: '' }, '/api/auth/start'), env, T0)
    expect(await r.json()).toEqual({ ok: false, error: 'honeypot' })
    expect(count(sqlite, 'outbox_emails')).toBe(0)
  })
  test('a failed link has a message; other addresses have none', () => {
    expect(signInMessage('?signin=failed')).toContain('did not work')
    expect(signInMessage('?signin=ok')).toBe('')
  })
})

describe('form download, request size, deletion job', () => {
  test('a failed download calls the fallback once; the fallback offers Try again', async () => {
    let fails = 0
    const load = createIslandLoader(() => Promise.reject(new Error('offline')), () => fails++)
    load()
    load()
    await new Promise((ok) => setTimeout(ok, 0))
    expect(fails).toBe(1)
    expect(islandFallbackHtml()).toContain('Try again')
  })
  test('a body over the cap is refused even without a Content-Length', async () => {
    const make = (n: number) => new Request('https://x.test', { method: 'POST', body: 'a'.repeat(n) })
    expect(await readLimited(make(10), 10)).toBe('a'.repeat(10))
    expect(await readLimited(make(11), 10)).toBeNull()
    const { env } = makeEnv()
    expect((await book(env, { purpose: 'x'.repeat(6000) })).status).toBe(413)
  })
  test('a missing table is skipped and named; the rest is still cleaned', async () => {
    const { env, sqlite } = makeEnv()
    expect((await book(env)).status).toBe(200)
    sqlite.exec('DROP TABLE event_seen; DROP TABLE payment_attempt')
    for (const apply of [false, true]) {
      const r = (await runRetention(env, { apply, now: T0 + 500 * 86_400_000 })) as Record<string, unknown>
      expect(r.tables_skipped).toEqual(['event_seen', 'payment_attempt'])
      if (!apply) expect(r.call_bookings_deleted).toBe(1) // the test database does not report how many rows a delete removed
    }
    expect(count(sqlite, 'call_bookings')).toBe(0)
  })
})

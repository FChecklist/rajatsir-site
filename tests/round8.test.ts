/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: round 8 (audit P09-A8 and P09-B8): the owner alert is reported only when it really went out; the per-e-mail cap key is filled and
 * retried; gmail aliases share one sign-in start limit; a large body is refused even without a Content-Length header; a failed address hash is
 * answered, not thrown. Each test was written to FAIL on the 2a2b328 code (the round-7 head) and to pass here.
 */
import { describe, expect, test } from 'bun:test'
import { handleBooking } from '../functions/_lib/booking'
import { handleEnquiry } from '../functions/_lib/enquiry'
import { handleLink, handleStart } from '../functions/_lib/auth'
import { handleAvailability } from '../functions/_lib/booking'
import { addDays } from '../src/shared/booking'
import { capKey } from '../src/shared/cap-key'
import { COOKIE, mintSession } from '../functions/_lib/session'
import { cookieFor, GOOD, makeEnv, mockNetwork, post } from './d1-shim'

const NOW = new Date('2026-11-28T10:00:00Z')
const T = '2026-11-28'
const CF = { CLOUDFLARE_EMAIL_TOKEN: 'test-token', CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef' }
const body = (over: Record<string, unknown> = {}) => ({ date: addDays(T, 40), slot: '11:00', name: 'Asha Verma', mobile: '98765 43210', purpose: 'Seed', adult: true, ...over })
async function bookAs(email: string, over: Record<string, unknown>, ip: string) {
  const cookie = `${COOKIE}=${await mintSession('test-auth', email, Date.now())}`
  return new Request('https://startup.rajatsir.test/api/booking', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'CF-Connecting-IP': ip, cookie },
    body: JSON.stringify({ ...body(over), email }),
  })
}

/** Cloudflare's send answers: success, and the recipients named (delivered) or not. */
function cloudflare(answer: 'delivered' | 'empty') {
  const real = globalThis.fetch
  const calls: string[] = []
  globalThis.fetch = (async (url: string | URL | Request) => {
    const u = String(url)
    if (u.includes('api.cloudflare.com')) {
      calls.push(u)
      const result = answer === 'delivered' ? { delivered: ['x@y.test'], queued: [], permanent_bounces: [] } : {}
      return new Response(JSON.stringify({ success: true, errors: [], result }), { status: 200 })
    }
    return real(url as never)
  }) as typeof fetch
  return { calls, restore: () => { globalThis.fetch = real } }
}

describe('round 8 / A8-MAJ-1, B8-MAJ-2: the page promises a call only when the owner alert really went out', () => {
  test('switch on, but Cloudflare says success with no recipients: not alerted, not mailed, the page does not promise a call', async () => {
    const net = cloudflare('empty')
    try {
      const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined, ...CF })
      const j = (await (await handleBooking(await bookAs('asha@startup.test', {}, '203.0.113.1'), env, NOW)).json()) as { owner_alerted: boolean; mailed: boolean }
      expect(j.owner_alerted).toBe(false)
      expect(j.mailed).toBe(false)
    } finally {
      net.restore()
    }
  })
  test('switch on and Cloudflare names a recipient: the owner is alerted and the booker is mailed', async () => {
    const net = cloudflare('delivered')
    try {
      const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined, ...CF })
      const j = (await (await handleBooking(await bookAs('asha@startup.test', {}, '203.0.113.2'), env, NOW)).json()) as { owner_alerted: boolean; mailed: boolean }
      expect(j.owner_alerted).toBe(true)
      expect(j.mailed).toBe(true)
      expect(net.calls.length).toBe(2)
    } finally {
      net.restore()
    }
  })
  test('switch on with no mail secrets: not alerted (no send at all)', async () => {
    const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined })
    const j = (await (await handleBooking(await bookAs('asha@startup.test', {}, '203.0.113.3'), env, NOW)).json()) as { owner_alerted: boolean }
    expect(j.owner_alerted).toBe(false)
  })
  test('enquiry: the owner mail did not go out (stub): the answer says so, so the page does not show a thank-you as if it had', async () => {
    const { env } = makeEnv()
    const j = (await (await handleEnquiry(post(GOOD, '203.0.113.4', { cookie: await cookieFor(GOOD.email) }), env, NOW)).json()) as { ok: boolean; owner_alerted: boolean }
    expect(j.ok).toBe(true)
    expect(j.owner_alerted).toBe(false)
  })
})

describe('round 8 / B8-MAJ-1, A8: the cap key is filled and retried; old rows still count', () => {
  test('a failed fill is retried on a later request: a third open booking from the same mailbox is refused (429)', async () => {
    const base = makeEnv()
    const raw = base.sqlite
    // Legacy rows written before the cap key existed, for the same mailbox written in another form.
    raw.query("INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at) VALUES ('legacy1', ?1, '11:00', 'Old', '9876543210', 'name@gmail.com', '', 'h', '2026-11-01T00:00:00Z')").run(addDays(T, 40))
    raw.query("INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at) VALUES ('legacy2', ?1, '11:00', 'Old', '9876543210', 'name@gmail.com', '', 'h', '2026-11-01T00:00:00Z')").run(addDays(T, 41))
    // The first fill fails once (a transient error); later requests must still fill and count.
    let failures = 1
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = base.env.DB as any
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const flaky: any = {
      prepare: (sql: string) => {
        if (failures > 0 && sql.startsWith('UPDATE call_bookings SET cap_key')) {
          failures--
          return { bind: () => ({ run: async () => { throw new Error('transient failure') } }) }
        }
        return db.prepare(sql)
      },
      batch: (xs: unknown[]) => db.batch(xs),
    }
    const env = { ...base.env, DB: flaky }
    await expect(handleBooking(await bookAs('name@gmail.com', { date: addDays(T, 50) }, '203.0.113.20'), env, NOW)).rejects.toThrow()
    const third = await handleBooking(await bookAs('na.me+x@gmail.com', { date: addDays(T, 52) }, '203.0.113.21'), env, NOW)
    expect(third.status).toBe(429) // the two legacy rows count for this mailbox
    expect(((await third.json()) as { error: string }).error).toBe('too_many_open')
  })
  test('a row written after the column exists with an empty key (a 1.4.5 write during a rollback) still counts for its mailbox', async () => {
    const { env, sqlite } = makeEnv()
    await handleAvailability(env, NOW) // adds the column and fills
    sqlite.query("INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at, cap_key) VALUES ('roll1', ?1, '11:00', 'Old', '9876543210', 'roll@startup.test', '', 'h', '2026-11-01T00:00:00Z', '')").run(addDays(T, 40))
    sqlite.query("INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at, cap_key) VALUES ('roll2', ?1, '11:00', 'Old', '9876543210', 'roll@startup.test', '', 'h', '2026-11-01T00:00:00Z', '')").run(addDays(T, 41))
    const r = await handleBooking(await bookAs('roll@startup.test', { date: addDays(T, 50) }, '203.0.113.30'), env, NOW)
    expect(r.status).toBe(429)
  })
})

describe('round 8 / A8 minor: sign-in start limits count gmail aliases once', () => {
  test('three gmail alias spellings share the 3-an-hour limit; the fourth is refused', async () => {
    const net = mockNetwork(true)
    try {
      const { env } = makeEnv()
      const spellings = ['name+1@gmail.com', 'na.me@gmail.com', 'n.a.m.e+2@gmail.com', 'name@gmail.com']
      const statuses: number[] = []
      for (let i = 0; i < spellings.length; i++) {
        const r = await handleStart(post({ email: spellings[i], turnstileToken: 'ok' }, `198.18.7.${i + 1}`, { cookie: '' }, '/api/auth/start'), env, NOW.getTime())
        statuses.push(r.status)
      }
      expect(statuses.slice(0, 3)).toEqual([200, 200, 200])
      expect(statuses[3]).toBe(429)
      expect(capKey('n.a.m.e+2@gmail.com')).toBe('name@gmail.com')
    } finally {
      net.restore()
    }
  })
})

describe('round 8 / A8 minor: a large body is refused even without a Content-Length header; a failed hash is answered', () => {
  test('a booking body over the limit, sent without a Content-Length header, gets 413', async () => {
    const { env } = makeEnv()
    const big = JSON.stringify({ ...body(), purpose: 'x'.repeat(6000) })
    const stream = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(big)); c.close() } })
    const req = new Request('https://startup.rajatsir.test/api/booking', { method: 'POST', headers: { 'content-type': 'application/json' }, body: stream, duplex: 'half' } as RequestInit)
    expect(req.headers.get('content-length')).toBeNull()
    const r = await handleBooking(req, env, NOW)
    expect(r.status).toBe(413)
  })
  test('the confirm POST answers 500 (not an exception) when the address hash cannot be made', async () => {
    const { env } = makeEnv({ IP_SALT_SECRET: undefined })
    const form = new URLSearchParams({ id: 'x', e: 'a@b.test', t: 'y', next: 'book', n: 'abc' })
    const r = await handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: 'rs_link_nonce=abc' }, body: form.toString() }), env, NOW.getTime())
    expect(r.status).toBe(500)
  })
})

describe('round 9 / A9 M-1: the booker mail promises a call only when the owner alert went out', () => {
  /** Cloudflare answers per recipient: the owner's address can be made to fail, the booker's to succeed. */
  function perRecipient(ownerOk: boolean) {
    const real = globalThis.fetch
    const sent: { to: string[]; text: string }[] = []
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url)
      if (u.includes('api.cloudflare.com')) {
        const body = JSON.parse(String(init?.body ?? '{}')) as { to: string[]; text: string }
        sent.push({ to: body.to, text: body.text })
        const toOwner = body.to[0] === 'rajatsiroffice@gmail.com'
        if (toOwner && !ownerOk) return new Response('{}', { status: 500 })
        return new Response(JSON.stringify({ success: true, errors: [], result: { delivered: body.to, queued: [] } }), { status: 200 })
      }
      return real(url as never)
    }) as typeof fetch
    return { sent, restore: () => { globalThis.fetch = real } }
  }
  test('owner alert failed, booker mail sent: the booker mail does NOT say Rajat Sir will call', async () => {
    const m = perRecipient(false)
    try {
      const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined, ...CF })
      const j = (await (await handleBooking(await bookAs('asha@startup.test', {}, '203.0.113.50'), env, NOW)).json()) as { owner_alerted: boolean; mailed: boolean }
      expect(j.owner_alerted).toBe(false)
      expect(j.mailed).toBe(true)
      const booker = m.sent.find((x) => x.to[0] === 'asha@startup.test')!
      expect(booker.text).not.toContain('will call you')
      expect(booker.text).toContain('Your request is saved')
    } finally {
      m.restore()
    }
  })
  test('owner alert and booker mail both sent: the booker mail keeps the call promise', async () => {
    const m = perRecipient(true)
    try {
      const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined, ...CF })
      await handleBooking(await bookAs('asha@startup.test', {}, '203.0.113.51'), env, NOW)
      const booker = m.sent.find((x) => x.to[0] === 'asha@startup.test')!
      expect(booker.text).toContain('Rajat Sir will call you at the time you chose')
    } finally {
      m.restore()
    }
  })
})

describe('round 9 / B9 m-2: the confirm POST has a size cap', () => {
  test('a confirm body over 4000 bytes is refused with 413 (read stops at the cap)', async () => {
    const { env } = makeEnv()
    const big = 'a=' + 'x'.repeat(6000)
    const r = await handleLink(new Request('https://x.test/api/auth/link', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'https://x.test', 'sec-fetch-site': 'same-origin', cookie: 'rs_link_nonce=abc' }, body: big }), env, NOW.getTime())
    expect(r.status).toBe(413)
  })
})


describe('round 10 / B10: text-true limits and the cap key', () => {
  test('a local part that starts with "+" keeps its own key (no collapse of all such addresses to one)', () => {
    expect(capKey('+a@outlook.com')).not.toBe(capKey('+b@outlook.com'))
    expect(capKey('name+tag@outlook.com')).toBe('name@outlook.com')
    expect(capKey('+a@gmail.com')).toBe('+a@gmail.com')
  })
  test('a sign-in start body over 4,000 bytes is refused (400), not read in full', async () => {
    const { env } = makeEnv()
    const big = JSON.stringify({ email: 'a@b.test', turnstileToken: 'x', pad: 'y'.repeat(5000) })
    const r = await handleStart(new Request('https://x.test/api/auth/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: big }), env, NOW.getTime())
    expect(r.status).toBe(400)
  })
})

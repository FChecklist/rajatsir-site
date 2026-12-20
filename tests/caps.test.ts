/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the per-e-mail caps (2 open bookings; 5 enquiries in 24 hours) are atomic (one statement) and count one mailbox once, however it is
 * written (audit P09-B7 F-B7-01 and F-B7-02). Parallel requests are run with a gap between each database step, so they really interleave.
 */
import { describe, expect, test } from 'bun:test'
import { handleAvailability, handleBooking } from '../functions/_lib/booking'
import { handleEnquiry } from '../functions/_lib/enquiry'
import { capKey } from '../src/shared/cap-key'
import { addDays } from '../src/shared/booking'
import { cookieFor, GOOD, makeEnv, mockNetwork, post } from './d1-shim'
import { mintSession, COOKIE } from '../functions/_lib/session'

const NOW = new Date('2026-11-28T10:00:00Z')
const T = '2026-11-28'
const body = (over: Record<string, unknown> = {}) => ({ date: addDays(T, 40), slot: '11:00', name: 'Asha Verma', mobile: '98765 43210', purpose: 'Seed', adult: true, ...over })
const bookReq = async (email: string, over: Record<string, unknown>, ip: string) => {
  const cookie = `${COOKIE}=${await mintSession('test-auth', email, Date.now())}`
  return new Request('https://startup.rajatsir.test/api/booking', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'CF-Connecting-IP': ip, cookie },
    body: JSON.stringify({ ...body(over), email }),
  })
}
/** The same database, but every step waits one turn first, so parallel requests interleave between their statements. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function interleaved(env: ReturnType<typeof makeEnv>['env']): any {
  const tick = () => new Promise<void>((r) => setTimeout(r, 1))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const wrap = (st: any): any => ({
    bind: (...a: unknown[]) => wrap(st.bind(...a)),
    run: async () => { await tick(); return st.run() },
    first: async () => { await tick(); return st.first() },
    all: async () => { await tick(); return st.all() },
    exec: () => st.exec(), // used by the test database's batch() for the first-use tables
  })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = env.DB as any
  return { ...env, DB: { prepare: (sql: string) => wrap(db.prepare(sql)), batch: (xs: unknown[]) => db.batch(xs) } }
}

describe('1.4.6 B7-F02: the cap key counts one mailbox once', () => {
  test('gmail ignores dots and +tags, googlemail is the same mailbox, other providers lose only the +tag', () => {
    expect(capKey('name+1@gmail.com')).toBe('name@gmail.com')
    expect(capKey('na.me@gmail.com')).toBe('name@gmail.com')
    expect(capKey('N.A.M.E+x@GoogleMail.com')).toBe('name@gmail.com')
    expect(capKey('  Asha@Example.COM ')).toBe('asha@example.com')
    expect(capKey('a+b@outlook.com')).toBe('a@outlook.com')
    expect(capKey('ｎａｍｅ@gmail.com')).toBe('name@gmail.com') // full-width letters are the same mailbox after NFKC
    expect(capKey('a.b@outlook.com')).toBe('a.b@outlook.com')
  })
  test('gmail aliases share the two open booking dates: a third alias is refused', async () => {
    const { env, sqlite } = makeEnv()
    const aliases = ['name@gmail.com', 'na.me@gmail.com', 'name+1@gmail.com']
    const statuses: number[] = []
    for (let i = 0; i < 3; i++) statuses.push((await handleBooking(await bookReq(aliases[i]!, { date: addDays(T, 31 + i) }, `203.0.113.${40 + i}`), env, NOW)).status)
    expect(statuses).toEqual([200, 200, 429])
    expect((sqlite.query('SELECT COUNT(*) n FROM call_bookings').get() as { n: number }).n).toBe(2)
  })
  test('gmail aliases share the 5 enquiries a day', async () => {
    const { env, sqlite } = makeEnv()
    const variants = ['name@gmail.com', 'na.me@gmail.com', 'n.a.m.e@gmail.com', 'name+a@gmail.com', 'name+b@gmail.com', 'name+c@gmail.com']
    const statuses: number[] = []
    for (let i = 0; i < variants.length; i++) {
      statuses.push((await handleEnquiry(post({ ...GOOD, email: variants[i] }, `203.0.113.${60 + i}`, { cookie: await cookieFor(variants[i]!) }), env, NOW)).status)
    }
    expect(statuses.filter((x) => x === 200).length).toBe(5)
    expect((sqlite.query('SELECT COUNT(*) n FROM enquiries').get() as { n: number }).n).toBe(5)
  })
})

describe('1.4.6 B7-F01: the per-e-mail caps hold when requests run in parallel', () => {
  test('six parallel booking requests from one mailbox, with a gap between every database step: at most 2 saved', async () => {
    const { env, sqlite } = makeEnv()
    const slow = interleaved(env)
    const reqs = await Promise.all(Array.from({ length: 6 }, (_, i) => bookReq('race@startup.test', { date: addDays(T, 31 + i) }, `203.0.113.${80 + i}`)))
    const answers = await Promise.all(reqs.map((r) => handleBooking(r, slow, NOW)))
    expect(answers.filter((a) => a.status === 200).length).toBe(2)
    expect((sqlite.query('SELECT COUNT(*) n FROM call_bookings').get() as { n: number }).n).toBe(2)
  })
  test('eight parallel enquiries from one mailbox, interleaved: at most 5 saved and at most 5 owner mails', async () => {
    const net = mockNetwork()
    try {
      const { env, sqlite } = makeEnv()
      const slow = interleaved(env)
      const cookie = await cookieFor(GOOD.email)
      const answers = await Promise.all(Array.from({ length: 8 }, (_, i) => handleEnquiry(post(GOOD, `203.0.113.${100 + i}`, { cookie }), slow, NOW)))
      expect(answers.filter((a) => a.status === 200).length).toBe(5)
      expect((sqlite.query('SELECT COUNT(*) n FROM enquiries').get() as { n: number }).n).toBe(5)
      expect((sqlite.query('SELECT COUNT(*) n FROM outbox_emails').get() as { n: number }).n).toBeLessThanOrEqual(5)
    } finally {
      net.restore()
    }
  })
})

describe('1.4.6 B7-F02 / F01: rows written before the cap key existed are counted', () => {
  test('the first use fills the cap key of old rows from their e-mail address', async () => {
    const { env, sqlite } = makeEnv()
    // An old row, as written before the cap key column existed (the column is absent until the first use).
    sqlite.query("INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at) VALUES ('old1', ?1, '11:00', 'Old', '9876543210', 'Na.Me+x@gmail.com', '', 'h', '2026-11-01T00:00:00Z')").run(addDays(T, 40))
    await handleAvailability(env, NOW)
    expect((sqlite.query("SELECT cap_key FROM call_bookings WHERE id='old1'").get() as { cap_key: string }).cap_key).toBe('name@gmail.com')
  })
})


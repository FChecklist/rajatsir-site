// Free 30-minute call booking: date window, India-time boundary, the one open slot, double-booking, input checks, rate limit.
import { describe, expect, test } from 'bun:test'
import { handleAvailability, handleBooking, BOOKINGS_PER_IP_PER_HOUR } from '../functions/_lib/booking'
import { addDays, inWindow, istToday, normaliseMobile, slotsForDay, validateBooking, windowDates, normaliseBooking } from '../src/shared/booking'
import { makeEnv } from './d1-shim'

const NOW = new Date('2026-11-28T10:00:00Z') // 15:30 in India, Saturday 28 Nov
const T = '2026-11-28'

const body = (over: Record<string, unknown> = {}) => ({
  date: addDays(T, 3),
  slot: '11:00',
  name: 'Asha Verma',
  mobile: '98765 43210',
  email: 'Asha@Startup.test',
  purpose: 'Seed round for a farm-tech app',
  ...over,
})
const req = (b: unknown, ip = '203.0.113.7', ct = 'application/json') =>
  new Request('https://startup.rajatsir.test/api/booking', {
    method: 'POST',
    headers: { 'content-type': ct, 'CF-Connecting-IP': ip },
    body: typeof b === 'string' ? b : JSON.stringify(b),
  })
const rows = (db: ReturnType<typeof makeEnv>['sqlite']) => db.query('SELECT * FROM call_bookings').all() as Record<string, string>[]

describe('date window (India time)', () => {
  test('is today plus the next 31 days: 32 dates, in order', () => {
    const w = windowDates(NOW)
    expect(w.length).toBe(32)
    expect(w[0]).toBe(T)
    expect(w[31]).toBe('2026-12-29')
    expect(new Set(w).size).toBe(32)
  })
  test('midnight in India: 18:29:59 UTC is still the same day, 18:30:00 UTC is the next day', () => {
    expect(istToday(new Date('2026-11-28T18:29:59Z'))).toBe('2026-11-28')
    expect(istToday(new Date('2026-11-28T18:30:00Z'))).toBe('2026-11-29')
    expect(windowDates(new Date('2026-11-28T18:30:00Z'))[0]).toBe('2026-11-29')
    expect(istToday(new Date('2026-12-31T19:00:00Z'))).toBe('2027-01-01') // year end
  })
  test('yesterday and day 33 are outside; day 32 (today + 31) is inside; impossible dates are refused', () => {
    expect(inWindow('2026-11-27', NOW)).toBe(false)
    expect(inWindow('2026-12-29', NOW)).toBe(true)
    expect(inWindow('2026-12-30', NOW)).toBe(false)
    expect(inWindow('2026-02-30', NOW)).toBe(false)
    expect(inWindow('28-11-2026', NOW)).toBe(false)
    expect(inWindow(undefined, NOW)).toBe(false)
  })
})

describe('slots', () => {
  test('every day shows exactly four slots; only 11:00 to 11:30 AM is available', () => {
    const s = slotsForDay(addDays(T, 2), [], NOW)
    expect(s.map((x) => x.label)).toEqual(['11:00 to 11:30 AM', '11:30 AM to 12:00 noon', '2:00 to 2:30 PM', '2:30 to 3:00 PM'])
    expect(s.map((x) => x.state)).toEqual(['available', 'booked', 'booked', 'booked'])
  })
  test('a booked 11:00 slot turns the whole day to booked', () => {
    expect(slotsForDay(addDays(T, 2), ['11:00'], NOW).every((x) => x.state === 'booked')).toBe(true)
  })
  test('today 11:00 is closed once it is 11:00 in India (05:30 UTC), open just before', () => {
    expect(slotsForDay(T, [], new Date('2026-11-28T05:29:00Z'))[0]!.state).toBe('available')
    expect(slotsForDay(T, [], new Date('2026-11-28T05:30:00Z'))[0]!.state).toBe('booked')
  })
})

describe('input checks', () => {
  test('only the 11:00 slot can be asked for', () => {
    for (const slot of ['11:30', '14:00', '14:30', '', '11:00 ']) {
      const e = validateBooking(normaliseBooking(body({ slot: slot })), NOW)
      if (slot.trim() === '11:00') expect(e.slot).toBeUndefined()
      else expect(e.slot).toBeDefined()
    }
  })
  test('mobile and e-mail formats', () => {
    expect(normaliseMobile('+91 98765-43210')).toBe('9876543210')
    expect(normaliseMobile('09876543210')).toBe('9876543210')
    expect(normaliseMobile('1234567890')).toBe('')
    expect(normaliseMobile('98765')).toBe('')
    const e = validateBooking(normaliseBooking(body({ mobile: '12345', email: 'not-an-email', name: ' ' })), NOW)
    expect(Object.keys(e).sort()).toEqual(['email', 'mobile', 'name'])
  })
  test('purpose is optional', () => {
    expect(validateBooking(normaliseBooking(body({ purpose: '' })), NOW)).toEqual({})
  })
})

describe('availability and booking handler (real SQLite, real migration)', () => {
  test('availability: 32 days x 4 slots, no personal data in the answer', async () => {
    const { env } = makeEnv()
    await handleBooking(req(body()), env, NOW)
    const j = (await (await handleAvailability(env, NOW)).json()) as { today: string; days: { date: string; slots: { state: string }[] }[] }
    expect(j.today).toBe(T)
    expect(j.days.length).toBe(32)
    expect(j.days.every((d) => d.slots.length === 4)).toBe(true)
    expect(j.days.find((d) => d.date === addDays(T, 3))!.slots.every((s) => s.state === 'booked')).toBe(true)
    expect(j.days.find((d) => d.date === addDays(T, 4))!.slots[0]!.state).toBe('available')
    expect(JSON.stringify(j)).not.toContain('Asha')
    expect(JSON.stringify(j)).not.toContain('98765')
  })

  test('a good booking is stored (re-read from the database), the IP is hashed, nothing is mailed', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleBooking(req(body()), env, NOW)
    expect(r.status).toBe(200)
    const j = (await r.json()) as { ok: boolean; ref: string; date: string; slot: string }
    expect(j).toMatchObject({ ok: true, date: addDays(T, 3), slot: '11:00' })
    const saved = rows(sqlite)
    expect(saved.length).toBe(1)
    expect(saved[0]).toMatchObject({ slot_date: addDays(T, 3), slot_time: '11:00', name: 'Asha Verma', mobile: '9876543210', email: 'asha@startup.test' })
    expect(saved[0]!.ip_hash).toMatch(/^[0-9a-f]{32}$/)
    expect(JSON.stringify(saved)).not.toContain('203.0.113.7')
    expect((sqlite.query('SELECT COUNT(*) n FROM outbox_emails').get() as { n: number }).n).toBe(0)
  })

  test('the same day cannot be booked twice (second answer 409, still one row)', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body(), '198.51.100.1'), env, NOW)).status).toBe(200)
    const second = await handleBooking(req(body({ name: 'Someone Else' }), '198.51.100.2'), env, NOW)
    expect(second.status).toBe(409)
    expect(((await second.json()) as { error: string }).error).toBe('slot_taken')
    const saved = rows(sqlite)
    expect(saved.length).toBe(1)
    expect(saved[0]!.name).toBe('Asha Verma')
  })

  test('two bookings arriving together: exactly one wins', async () => {
    const { env, sqlite } = makeEnv()
    const [a, b] = await Promise.all([handleBooking(req(body(), '198.51.100.1'), env, NOW), handleBooking(req(body(), '198.51.100.2'), env, NOW)])
    expect([a.status, b.status].sort()).toEqual([200, 409])
    expect(rows(sqlite).length).toBe(1)
  })

  test('refuses out-of-window dates, other slots, bad details (422, nothing stored)', async () => {
    const { env, sqlite } = makeEnv()
    for (const o of [{ date: '2026-11-27' }, { date: '2026-12-30' }, { slot: '14:00' }, { slot: '11:30' }, { mobile: '123' }, { email: 'x' }, { name: '' }]) {
      const r = await handleBooking(req(body(o), `198.51.100.${Math.floor(Math.random() * 200)}`), env, NOW)
      expect(r.status).toBe(422)
    }
    expect(rows(sqlite).length).toBe(0)
  })

  test('today after 11:00 India time is refused; a day just before midnight India counts as today', async () => {
    const { env } = makeEnv()
    expect((await handleBooking(req(body({ date: T })), env, NOW)).status).toBe(422)
    const early = new Date('2026-11-28T04:00:00Z') // 09:30 in India
    expect((await handleBooking(req(body({ date: T }), '198.51.100.9'), env, early)).status).toBe(200)
    const lateUtc = new Date('2026-11-28T20:00:00Z') // already 29 Nov 01:30 in India: 28 Nov is gone
    expect((await handleBooking(req(body({ date: T }), '198.51.100.10'), env, lateUtc)).status).toBe(422)
  })

  test('rate limit by IP: the 4th try in an hour is refused, another IP is fine', async () => {
    const { env } = makeEnv()
    for (let i = 0; i < BOOKINGS_PER_IP_PER_HOUR; i++) expect((await handleBooking(req(body({ date: addDays(T, 5 + i) })), env, NOW)).status).toBe(200)
    expect((await handleBooking(req(body({ date: addDays(T, 20) })), env, NOW)).status).toBe(429)
    expect((await handleBooking(req(body({ date: addDays(T, 20) }), '198.51.100.77'), env, NOW)).status).toBe(200)
  })

  test('honeypot, bad JSON and wrong content type are handled', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body({ website: 'http://spam' })), env, NOW)).status).toBe(200)
    expect(rows(sqlite).length).toBe(0)
    expect((await handleBooking(req('{nope'), env, NOW)).status).toBe(400)
    expect((await handleBooking(req(body(), '203.0.113.7', 'text/plain'), env, NOW)).status).toBe(415)
  })
})

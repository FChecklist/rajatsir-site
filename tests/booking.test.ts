/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: 1st discussion booking tests. 1.4.6 adds: a lost answer is answered with the same booking (F02); the 18-or-older tick is required and recorded (F03).
 */
// 1st discussion (30-minute call) booking: date window (today+31 to today+61), India-time boundary, the one open slot, double-booking, input checks, rate limit.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { handleAvailability, handleBooking, BOOKINGS_PER_IP_PER_HOUR } from '../functions/_lib/booking'
import { APP_VERSION, compareVersions, newerVersionNotice, addDays, inWindow, istToday, normaliseMobile, slotsForDay, validateBooking, windowDates, normaliseBooking } from '../src/shared/booking'
import { makeEnv } from './d1-shim'
import { mintSession, COOKIE } from '../functions/_lib/session'

const NOW = new Date('2026-11-28T10:00:00Z') // 15:30 in India, Saturday 28 Nov
const T = '2026-11-28'

const body = (over: Record<string, unknown> = {}) => ({
  date: addDays(T, 40),
  slot: '11:00',
  name: 'Asha Verma',
  mobile: '98765 43210',
  email: 'Asha@Startup.test',
  purpose: 'Seed round for a farm-tech app',
  adult: true, // 1.4.6: the visitor ticked "I confirm I am 18 or older"
  ...over,
})
// A verified-e-mail session for each address the tests book with (makeEnv's AUTH_SECRET is 'test-auth').
const SESSIONS: Record<string, string> = {
  'asha@startup.test': await mintSession('test-auth', 'asha@startup.test', Date.now()),
  'other@x.test': await mintSession('test-auth', 'other@x.test', Date.now()),
}
const req = (b: unknown, ip = '203.0.113.7', ct = 'application/json', cookie?: string) => {
  const email = typeof b === 'object' && b !== null ? String((b as { email?: string }).email ?? body().email).trim().toLowerCase() : ''
  const sess = cookie ?? (SESSIONS[email] ? `${COOKIE}=${SESSIONS[email]}` : undefined)
  return new Request('https://startup.rajatsir.test/api/booking', {
    method: 'POST',
    headers: { 'content-type': ct, 'CF-Connecting-IP': ip, ...(sess ? { cookie: sess } : {}) },
    body: typeof b === 'string' ? b : JSON.stringify(b),
  })
}
const rows = (db: ReturnType<typeof makeEnv>['sqlite']) => db.query('SELECT * FROM call_bookings').all() as Record<string, string>[]

describe('date window (India time)', () => {
  test('starts at today+31 and runs 31 dates to today+61, in order', () => {
    const w = windowDates(NOW)
    expect(w.length).toBe(31)
    expect(w[0]).toBe(addDays(T, 31)) // 2026-12-29
    expect(w[0]).toBe('2026-12-29')
    expect(w[30]).toBe(addDays(T, 61)) // 2027-01-28
    expect(new Set(w).size).toBe(31)
  })
  test('boundaries: today, today+30 rejected; today+31 and the last day accepted; the day after the last rejected', () => {
    expect(inWindow(T, NOW)).toBe(false)
    expect(inWindow(addDays(T, 30), NOW)).toBe(false)
    expect(inWindow(addDays(T, 31), NOW)).toBe(true)
    expect(inWindow(addDays(T, 61), NOW)).toBe(true)
    expect(inWindow(addDays(T, 62), NOW)).toBe(false)
    expect(inWindow('2026-02-30', NOW)).toBe(false)
    expect(inWindow('28-11-2026', NOW)).toBe(false)
    expect(inWindow(undefined, NOW)).toBe(false)
  })
  test('midnight in India: 18:29:59 UTC is still the same day, 18:30:00 UTC rolls the whole window forward by one', () => {
    expect(istToday(new Date('2026-11-28T18:29:59Z'))).toBe('2026-11-28')
    expect(istToday(new Date('2026-11-28T18:30:00Z'))).toBe('2026-11-29')
    expect(windowDates(new Date('2026-11-28T18:29:59Z'))[0]).toBe('2026-12-29')
    expect(windowDates(new Date('2026-11-28T18:30:00Z'))[0]).toBe('2026-12-30')
    expect(inWindow('2026-12-29', new Date('2026-11-28T18:30:00Z'))).toBe(false) // today+30 now
    expect(istToday(new Date('2026-12-31T19:00:00Z'))).toBe('2027-01-01') // year end
  })
})

describe('slots', () => {
  test('every day shows exactly four slots; only 11:00 to 11:30 AM is available', () => {
    const s = slotsForDay(addDays(T, 40), [])
    expect(s.map((x) => x.label)).toEqual(['11:00 to 11:30 AM', '11:30 AM to 12:00 noon', '2:00 to 2:30 PM', '2:30 to 3:00 PM'])
    expect(s.map((x) => x.state)).toEqual(['available', 'booked', 'booked', 'booked'])
  })
  test('a booked 11:00 slot turns the whole day to booked', () => {
    expect(slotsForDay(addDays(T, 40), ['11:00']).every((x) => x.state === 'booked')).toBe(true)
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
  test('the e-mail must be one plain address: commas, semicolons, angle brackets, spaces, quotes and a second @ are refused; ordinary addresses pass', () => {
    const bad = ['a@b.test,c@d.test', 'a@b.test;c@d.test', 'Asha <a@b.test>', 'a@b.test>', 'a b@c.test', 'a@b .test', '"a"@b.test', 'a@b@c.test', 'a@b.t', 'a(b)@c.test', 'a\\b@c.test']
    for (const m of bad) expect([m, 'email' in validateBooking(normaliseBooking(body({ email: m })), NOW)]).toEqual([m, true])
    for (const m of ['asha@startup.test', 'a.b+c@mail.example.co.in', 'o.neil@x.test', 'x_y-z@sub.domain.org']) expect([m, 'email' in validateBooking(normaliseBooking(body({ email: m })), NOW)]).toEqual([m, false])
  })
  test('Bangladesh mobiles: +880, 880 and local 01 forms are accepted and stored as +880', () => {
    for (const p of ['+8801712345678', '8801712345678', '01712345678', '+880 1712-345678', '(+880) 1712 345678'])
      expect(normaliseMobile(p)).toBe('+8801712345678')
    for (const n of ['3', '4', '5', '6', '7', '8', '9']) {
      expect(normaliseMobile(`01${n}12345678`)).toBe(`+8801${n}12345678`)
      expect(validateBooking(normaliseBooking(body({ mobile: `+8801${n}12345678` })), NOW)).toEqual({})
    }
  })
  test('Bangladesh look-alikes and other countries are rejected', () => {
    for (const p of [
      '01012345678', '01112345678', '01212345678', '+8801212345678', // operator digit must be 3 to 9
      '0171234567', '017123456789', '+880171234567', '+88017123456789', // one short, one long
      '1712345678', '+88001712345678', '008801712345678', '+8802712345678', // no prefix, doubled 0, landline
      '0171234567a', '+971501234567', '+14155550123', '+447911123456',
    ]) expect([p, normaliseMobile(p)]).toEqual([p, ''])
  })
  test('Indian forms are unchanged, including numbers that begin 880', () => {
    for (const p of ['9876543210', '+919876543210', '919876543210', '09876543210']) expect(normaliseMobile(p)).toBe('9876543210')
    expect(normaliseMobile('8801712345')).toBe('8801712345')
    expect(normaliseMobile('+91 88017 12345')).toBe('8801712345')
    expect(normaliseMobile('5876543210')).toBe('')
  })
  test('purpose is optional', () => {
    expect(validateBooking(normaliseBooking(body({ purpose: '' })), NOW)).toEqual({})
  })
})

describe('availability and booking handler (real SQLite, real migration)', () => {
  test('a Bangladesh mobile is booked and stored as +880; a bad one is refused and nothing is stored', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body({ mobile: '01212345678' })), env, NOW)).status).toBe(422)
    expect(rows(sqlite).length).toBe(0)
    expect((await handleBooking(req(body({ mobile: '01712-345678' })), env, NOW)).status).toBe(200)
    expect(rows(sqlite).map((r) => r.mobile)).toEqual(['+8801712345678'])
  })
  test('availability: 31 days x 4 slots, no personal data in the answer', async () => {
    const { env } = makeEnv()
    await handleBooking(req(body()), env, NOW)
    const j = (await (await handleAvailability(env, NOW)).json()) as { today: string; days: { date: string; slots: { state: string }[] }[] }
    expect(j.today).toBe(T)
    expect(j.days[0]!.date).toBe(addDays(T, 31))
    expect(j.days.length).toBe(31)
    expect(j.days.every((d) => d.slots.length === 4)).toBe(true)
    expect(j.days.find((d) => d.date === addDays(T, 40))!.slots.every((s) => s.state === 'booked')).toBe(true)
    expect(j.days.find((d) => d.date === addDays(T, 41))!.slots[0]!.state).toBe('available')
    expect(JSON.stringify(j)).not.toContain('Asha')
    expect(JSON.stringify(j)).not.toContain('98765')
  })

  test('a good booking is stored (re-read from the database), the IP is hashed, nothing is mailed', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleBooking(req(body()), env, NOW)
    expect(r.status).toBe(200)
    const j = (await r.json()) as { ok: boolean; ref: string; date: string; slot: string }
    expect(j).toMatchObject({ ok: true, date: addDays(T, 40), slot: '11:00' })
    const saved = rows(sqlite)
    expect(saved.length).toBe(1)
    expect(saved[0]).toMatchObject({ slot_date: addDays(T, 40), slot_time: '11:00', name: 'Asha Verma', mobile: '9876543210', email: 'asha@startup.test' })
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

  test('two different people arriving together: exactly one wins, the other is told the day is taken', async () => {
    const { env, sqlite } = makeEnv()
    const [a, b] = await Promise.all([
      handleBooking(req(body(), '198.51.100.1'), env, NOW),
      handleBooking(req(body({ name: 'Someone Else' }), '198.51.100.2'), env, NOW),
    ])
    expect([a.status, b.status].sort()).toEqual([200, 409])
    expect(rows(sqlite).length).toBe(1)
  })
  test('1.4.6 F02: the same request sent twice at once (a double press) gives the same booking both times, one row', async () => {
    const { env, sqlite } = makeEnv()
    const [a, b] = await Promise.all([handleBooking(req(body(), '198.51.100.1'), env, NOW), handleBooking(req(body(), '198.51.100.2'), env, NOW)])
    expect([a.status, b.status]).toEqual([200, 200])
    expect(((await a.json()) as { ref: string }).ref).toBe(((await b.json()) as { ref: string }).ref)
    expect(rows(sqlite).length).toBe(1)
  })

  test('refuses out-of-window dates, other slots, bad details (422, nothing stored)', async () => {
    const { env, sqlite } = makeEnv()
    for (const o of [{ date: T }, { date: addDays(T, 30) }, { date: addDays(T, 62) }, { slot: '14:00' }, { slot: '11:30' }, { mobile: '123' }, { email: 'x' }, { name: '' }]) {
      const r = await handleBooking(req(body(o), `198.51.100.${Math.floor(Math.random() * 200)}`), env, NOW)
      expect(r.status).toBe(422)
    }
    expect(rows(sqlite).length).toBe(0)
  })

  test('edges are enforced by the server: today+30 refused, today+31 and today+61 accepted, today+62 refused (IST midnight rolls the window)', async () => {
    const { env } = makeEnv()
    const ip = (n: number) => `198.51.100.${n}`
    // A different verified e-mail for each booking: one e-mail may hold only 2 open bookings (1.4.6 cap).
    const as = async (n: number, over: Record<string, unknown>, when: Date = NOW) => {
      const email = `visitor${n}@startup.test`
      const cookie = `${COOKIE}=${await mintSession('test-auth', email, Date.now())}`
      return handleBooking(req({ ...body(over), email }, ip(n), 'application/json', cookie), env, when)
    }
    expect((await as(1, { date: addDays(T, 30) })).status).toBe(422)
    expect((await as(2, { date: addDays(T, 31) })).status).toBe(200)
    expect((await as(3, { date: addDays(T, 61) })).status).toBe(200)
    expect((await as(4, { date: addDays(T, 62) })).status).toBe(422)
    const after = new Date('2026-11-28T18:30:00Z') // 29 Nov in India: 29 Dec is now today+30
    expect((await as(5, { date: '2026-12-29' }, after)).status).toBe(422)
    expect((await as(6, { date: '2026-12-30' }, after)).status).toBe(200)
    expect((await as(7, { date: '2027-01-29' }, after)).status).toBe(200)
  })

  test('rate limit by IP: the 4th try in an hour is refused, another IP is fine', async () => {
    const { env } = makeEnv()
    const as = async (n: number, date: string, ip: string) => {
      const email = `ip${n}@startup.test`
      const cookie = `${COOKIE}=${await mintSession('test-auth', email, Date.now())}`
      return handleBooking(req({ ...body({ date }), email }, ip, 'application/json', cookie), env, NOW)
    }
    for (let i = 0; i < BOOKINGS_PER_IP_PER_HOUR; i++) expect((await as(i, addDays(T, 35 + i), '198.51.100.1')).status).toBe(200)
    expect((await as(90, addDays(T, 50), '198.51.100.1')).status).toBe(429)
    expect((await as(91, addDays(T, 50), '198.51.100.77')).status).toBe(200)
  })

  // 1.4.6 after audit P09-A6 MAJOR-2 / P09-B6 MAJOR-1: one verified e-mail cannot take every open date.
  test('one verified e-mail with rotating addresses books at most 2 dates (the other dates stay open for visitors)', async () => {
    const { env, sqlite } = makeEnv()
    const cookie = `${COOKIE}=${await mintSession('test-auth', 'greedy@startup.test', Date.now())}`
    const statuses: number[] = []
    for (let i = 0; i < 31; i++) statuses.push((await handleBooking(req(body({ date: addDays(T, 31 + i), email: 'greedy@startup.test' }), `203.0.113.${100 + i}`, 'application/json', cookie), env, NOW)).status)
    expect(statuses.filter((x) => x === 200).length).toBe(2)
    expect(rows(sqlite).length).toBe(2)
  })
  test('the two-open-bookings cap does not block a repeat of one of them (a lost answer)', async () => {
    const { env } = makeEnv()
    expect((await handleBooking(req(body({ date: addDays(T, 31) })), env, NOW)).status).toBe(200)
    expect((await handleBooking(req(body({ date: addDays(T, 32) }), '198.51.100.5'), env, NOW)).status).toBe(200)
    const again = await handleBooking(req(body({ date: addDays(T, 31) }), '198.51.100.6'), env, NOW)
    expect(again.status).toBe(200)
    expect(((await again.json()) as { again: boolean }).again).toBe(true)
  })
  test('the success answer says whether the owner alert really went out (not merely whether the switch is on)', async () => {
    // The test database uses the local stub: nothing is really sent, so the owner is not alerted and the page must not promise a call (audit P09-A8).
    const on = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    const j = (await (await handleBooking(req(body()), on.env, NOW)).json()) as { owner_alerted: boolean; mailed: boolean }
    expect(j.owner_alerted).toBe(false)
    expect(j.mailed).toBe(false)
  })

  test('honeypot, bad JSON and wrong content type are handled', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body({ website: 'http://spam' })), env, NOW)).status).toBe(200)
    expect(rows(sqlite).length).toBe(0)
    expect((await handleBooking(req('{nope'), env, NOW)).status).toBe(400)
    expect((await handleBooking(req(body(), '203.0.113.7', 'text/plain'), env, NOW)).status).toBe(415)
  })
})

describe('v1.4.0 RS-3: booking confirmation e-mail to the booker and an alert to the owner, behind the BOOKING_MAIL_LIVE switch', () => {
  const CF = { CLOUDFLARE_EMAIL_TOKEN: 'cf-test-token', CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef' }
  const outbox = (sqlite: ReturnType<typeof makeEnv>['sqlite']) =>
    sqlite.query('SELECT to_addr, subject, body FROM outbox_emails ORDER BY id').all() as { to_addr: string; subject: string; body: string }[]

  test('switch off (the default): nothing is e-mailed, the booking is stored, and the page is told no confirmation was sent', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleBooking(req(body()), env, NOW)
    expect(r.status).toBe(200)
    expect(((await r.json()) as { mailed: boolean }).mailed).toBe(false)
    expect(rows(sqlite).length).toBe(1)
    expect(outbox(sqlite)).toEqual([])
  })

  test('only the exact value "1" turns it on: "true", "0", "yes" and "" send nothing', async () => {
    for (const v of ['true', '0', 'yes', '', ' 1']) {
      const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: v })
      expect(((await (await handleBooking(req(body()), env, NOW)).json()) as { mailed: boolean }).mailed).toBe(false)
      expect(outbox(sqlite)).toEqual([])
    }
  })

  test('switch on: one confirmation to the booker (day, time, number, Bangladesh time, no "we") and one alert to the owner, and both are re-read from the outbox', async () => {
    const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    const r = await handleBooking(req(body()), env, NOW)
    const j = (await r.json()) as { ok: boolean; ref: string; mailed: boolean }
    expect(r.status).toBe(200)
    // The test database uses the local stub: the mail goes to the outbox table, which is not a real send, so the page must not say "on its way" (1.4.6 A4).
    expect(j.mailed).toBe(false)
    const mails = outbox(sqlite)
    expect(mails.length).toBe(2)
    const [toBooker, toOwner] = [mails.find((m) => m.to_addr === 'asha@startup.test')!, mails.find((m) => m.to_addr === 'rajatsiroffice@gmail.com')!]
    expect(toBooker.subject).toBe('Your 1st discussion request with Rajat Sir is received')
    expect(toBooker.body).toContain('Dear Asha Verma,')
    expect(toBooker.body).toContain('Thank you. Your request for a 1st discussion (30 minutes) on')
    // The owner alert is not really sent in the stub, so the booker mail must not promise a call (audit P09-A9 M-1).
    expect(toBooker.body).not.toContain('will call you')
    expect(toBooker.body).toContain('Your request is saved.')
    expect(toBooker.body).not.toMatch(/is booked|\bare booked\b/)
    expect(toBooker.body).toContain('11:00 to 11:30 AM India time (11:30 AM in Bangladesh)')
    expect(toBooker.body).toContain(`Your booking number is ${j.ref}.`)
    expect(toBooker.body).not.toContain('After that')
    expect(toBooker.body).not.toMatch(/office|confirm(s|ed|ation)?\s+(of\s+)?(your|the)\s+booking|booking\s+(is|was)\s+confirmed/i) // audit M1: no office, no promise of a later confirmation
    expect([...toBooker.body.matchAll(/Rajat Sir will call you/g)].length).toBe(0) // no call promise unless the owner alert went out (stub: it did not)
    expect(toBooker.body).not.toMatch(/\b(we|our|us)\b/i)
    expect(toBooker.body).not.toMatch(/\bRs\b|\bfree\b/i)
    expect(toOwner.subject).toBe(`New 1st discussion: ${addDays(T, 40)} - Asha Verma`)
    expect(toOwner.body).toContain(j.ref)
    for (const s of ['Asha Verma', '9876543210', 'asha@startup.test', 'Seed round for a farm-tech app']) expect(toOwner.body).toContain(s)
    // the stored booking and the mail agree on the number
    expect(rows(sqlite)[0]!.id!.slice(0, 8).toUpperCase()).toBe(j.ref)
  })

  test('a mail that fails never fails or undoes the booking, and the page is not told a confirmation went out', async () => {
    const real = globalThis.fetch
    globalThis.fetch = (async () => new Response('{}', { status: 500 })) as unknown as typeof fetch
    try {
      const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
      const r = await handleBooking(req(body()), env, NOW)
      expect(r.status).toBe(200)
      expect(((await r.json()) as { mailed: boolean }).mailed).toBe(false)
      expect(rows(sqlite).length).toBe(1)
      globalThis.fetch = (async () => { throw new Error('network down') }) as unknown as typeof fetch
      const { env: env2, sqlite: s2 } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
      expect((await handleBooking(req(body()), env2, NOW)).status).toBe(200)
      expect(rows(s2).length).toBe(1)
    } finally {
      globalThis.fetch = real
    }
  })

  test('switch on but no mail key and no stub mode: nothing is sent and the page is not told it was', async () => {
    const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined })
    const j = (await (await handleBooking(req(body()), env, NOW)).json()) as { mailed: boolean }
    expect(j.mailed).toBe(false)
    expect(rows(sqlite).length).toBe(1)
  })

  test('a refused booking (bad mobile) or a taken slot sends no mail', async () => {
    const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    expect((await handleBooking(req(body({ mobile: '12345' })), env, NOW)).status).toBe(422)
    expect(outbox(sqlite)).toEqual([])
    expect((await handleBooking(req(body()), env, NOW)).status).toBe(200)
    expect(outbox(sqlite).length).toBe(2)
    expect((await handleBooking(req(body({ email: 'other@x.test' }), '203.0.113.8'), env, NOW)).status).toBe(409)
    expect(outbox(sqlite).length).toBe(2)
  })
  type Seen = { url: string; auth: string | null; body: Record<string, unknown> }
  const spy = (answer: () => Response | Promise<Response>) => {
    const real = globalThis.fetch
    const seen: Seen[] = []
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen.push({ url: String(url), auth: new Headers(init.headers).get('authorization'), body: JSON.parse(String(init.body)) as Record<string, unknown> })
      return answer()
    }) as unknown as typeof fetch
    return { seen, restore: () => { globalThis.fetch = real } }
  }
  const ok = () => new Response(JSON.stringify({ success: true, errors: [], result: { delivered: ['x@y.test'], queued: [], permanent_bounces: [] } }), { status: 200 })

  test('Cloudflare request shape: right address, bearer token, From booking@rajatsir.com, one recipient, plain text, Reply-To the owner Gmail for the booker and the booker for the owner', async () => {
    const s = spy(ok)
    try {
      const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
      const j = (await (await handleBooking(req(body()), env, NOW)).json()) as { mailed: boolean; ref: string }
      expect(j.mailed).toBe(true)
      expect(s.seen.length).toBe(2)
      for (const c of s.seen) {
        expect(c.url).toBe('https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/email/sending/send')
        expect(c.auth).toBe('Bearer cf-test-token')
        expect(c.body.from).toEqual({ address: 'booking@rajatsir.com', name: 'Rajat Agarwal, Startup Coach' })
        expect(Array.isArray(c.body.to) && (c.body.to as string[]).length).toBe(1)
        expect(typeof c.body.text).toBe('string')
        expect(c.body).not.toHaveProperty('html')
      }
      const toBooker = s.seen.find((c) => (c.body.to as string[])[0] === 'asha@startup.test')!
      const toOwner = s.seen.find((c) => (c.body.to as string[])[0] === 'rajatsiroffice@gmail.com')!
      expect(toBooker.body.reply_to).toBe('rajatsiroffice@gmail.com') // replies land in the owner's Gmail
      expect(toBooker.body.subject).toBe('Your 1st discussion request with Rajat Sir is received')
      expect(String(toBooker.body.text)).toContain(`Your booking number is ${j.ref}.`)
      expect(toOwner.body.reply_to).toBe('asha@startup.test')
      expect(outbox(sqlite)).toEqual([]) // with the Cloudflare secrets set, nothing goes to the local stub outbox
    } finally {
      s.restore()
    }
  })

  test('Resend is not used for the booking mails: the RESEND key alone sends nothing', async () => {
    const s = spy(ok)
    try {
      const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined, RESEND_API_KEY: 're_test' })
      expect(((await (await handleBooking(req(body()), env, NOW)).json()) as { mailed: boolean }).mailed).toBe(false)
      expect(s.seen).toEqual([])
    } finally {
      s.restore()
    }
  })

  test('switch off, or anything but the exact "1": no request is made even with both Cloudflare secrets set', async () => {
    const s = spy(ok)
    try {
      for (const v of [undefined, 'true', '0', 'yes', '', ' 1']) {
        const { env } = makeEnv({ BOOKING_MAIL_LIVE: v, ...CF })
        expect(((await (await handleBooking(req(body()), env, NOW)).json()) as { mailed: boolean }).mailed).toBe(false)
      }
      expect(s.seen).toEqual([])
    } finally {
      s.restore()
    }
  })

  test('Cloudflare refuses (HTTP 403, success false, or nobody delivered or queued): the booking stays stored and the page is not told a confirmation went out', async () => {
    const answers: (() => Response)[] = [
      () => new Response('{}', { status: 403 }),
      () => new Response(JSON.stringify({ success: false, errors: [{ code: 10202 }] }), { status: 200 }),
      () => new Response(JSON.stringify({ success: true, result: { delivered: [], queued: [] } }), { status: 200 }),
    ]
    for (const a of answers) {
      const s = spy(a)
      try {
        const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
        const r = await handleBooking(req(body()), env, NOW)
        expect(r.status).toBe(200)
        expect(((await r.json()) as { mailed: boolean }).mailed).toBe(false)
        expect(rows(sqlite).length).toBe(1)
      } finally {
        s.restore()
      }
    }
  })

  test('Cloudflare hangs: the booking answers within about 10 seconds (the two mails one after the other, each cut at 5 s), the booking is stored and the page is not told a confirmation went out', async () => {
    const real = globalThis.fetch
    let started = 0
    globalThis.fetch = ((_url: string, init: RequestInit) => {
      started++
      return new Promise((_res, rej) => init.signal!.addEventListener('abort', () => rej(new Error('timed out'))))
    }) as unknown as typeof fetch
    try {
      const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
      const t0 = Date.now()
      const r = await handleBooking(req(body()), env, NOW)
      const took = Date.now() - t0
      expect(r.status).toBe(200)
      expect(((await r.json()) as { mailed: boolean }).mailed).toBe(false)
      expect(started).toBe(2)
      expect(took).toBeGreaterThan(4000) // it really waited for the answer ...
      expect(took).toBeLessThan(11000) // ... the two sends now run one after the other (each gives up after 5 s), so about 10 s is the limit
      expect(rows(sqlite).length).toBe(1)
    } finally {
      globalThis.fetch = real
    }
  }, 20000)

  test('an account id that is not 32 hex characters is never put into the address: no request', async () => {
    const s = spy(ok)
    try {
      for (const bad of ['../x?y=1', 'acc123', '']) {
        const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: undefined, CLOUDFLARE_EMAIL_TOKEN: 't', CLOUDFLARE_ACCOUNT_ID: bad })
        expect(((await (await handleBooking(req(body()), env, NOW)).json()) as { mailed: boolean }).mailed).toBe(false)
      }
      expect(s.seen).toEqual([])
    } finally {
      s.restore()
    }
  })

})

describe('verified e-mail gate (audit B blocker)', () => {
  test('no verified session: refused with email-not-verified, nothing saved, no mail', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleBooking(req(body(), '198.51.100.90', 'application/json', ''), env, NOW)
    expect(r.status).toBe(401)
    expect(((await r.json()) as { error: string }).error).toBe('email-not-verified')
    expect(rows(sqlite).length).toBe(0)
  })
  test('a session for a different address does not allow this booking', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleBooking(req(body({ email: 'asha@startup.test' }), '198.51.100.91', 'application/json', `${COOKIE}=${SESSIONS['other@x.test']}`), env, NOW)
    expect(r.status).toBe(401)
    expect(rows(sqlite).length).toBe(0)
  })
  test('the matching verified session books normally', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body()), env, NOW)).status).toBe(200)
    expect(rows(sqlite).length).toBe(1)
  })
})

// Release 1.4.6 (audit P09-A1). These tests were written to FAIL on 1.4.5 and PASS on this branch.
describe('1.4.6 F02: a lost answer does not say "day just taken"', () => {
  test('the same booker sending the same request again gets their own booking back (200, same booking number, one row)', async () => {
    const { env, sqlite } = makeEnv()
    const first = await handleBooking(req(body(), '198.51.100.1'), env, NOW)
    expect(first.status).toBe(200)
    const ref = ((await first.json()) as { ref: string }).ref
    const again = await handleBooking(req(body(), '198.51.100.1'), env, NOW)
    expect(again.status).toBe(200)
    const j = (await again.json()) as { ok: boolean; ref: string; error?: string; mailed: boolean }
    expect(j.ok).toBe(true)
    expect(j.error).toBeUndefined()
    expect(j.ref).toBe(ref)
    expect(j.mailed).toBe(false) // no second mail is sent, so the page does not promise one
    expect(rows(sqlite).length).toBe(1)
  })
  test('someone else (different name or mobile) for the same day is still told the day is taken', async () => {
    const { env } = makeEnv()
    expect((await handleBooking(req(body()), env, NOW)).status).toBe(200)
    const other = await handleBooking(req(body({ name: 'Someone Else' })), env, NOW)
    expect(other.status).toBe(409)
    expect(((await other.json()) as { error: string }).error).toBe('slot_taken')
    const otherMobile = await handleBooking(req(body({ mobile: '9123456789' })), env, NOW)
    expect(((await otherMobile.json()) as { error: string }).error).toBe('slot_taken')
  })
})

describe('1.4.6 F03: the "18 or older" tick', () => {
  test('a request without the tick is refused (422) and nothing is saved', async () => {
    const { env, sqlite } = makeEnv()
    const r = await handleBooking(req(body({ adult: false })), env, NOW)
    expect(r.status).toBe(422)
    expect(((await r.json()) as { fields: Record<string, string> }).fields.adult).toContain('18 or older')
    const missing = await handleBooking(req({ ...body(), adult: undefined }), env, NOW)
    expect(missing.status).toBe(422)
    expect(rows(sqlite).length).toBe(0)
  })
  test('with the tick, the booking is saved and the time of the confirmation is recorded', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body()), env, NOW)).status).toBe(200)
    const saved = rows(sqlite)
    expect(saved.length).toBe(1)
    expect(saved[0]!.adult_confirmed_at).toBe(NOW.toISOString())
  })
  test('the shared rules: "on" from a tick box counts as ticked; no value counts as not ticked', () => {
    expect(normaliseBooking({ adult: 'on' }).adult).toBe(true)
    expect(normaliseBooking({}).adult).toBe(false)
    expect(validateBooking(normaliseBooking(body({ adult: false })), NOW).adult).toBeDefined()
    expect(validateBooking(normaliseBooking(body()), NOW)).toEqual({})
  })
  test('an older database without the column gets it on first use (no manual migration)', async () => {
    const { env, sqlite } = makeEnv() // the migration files do not have the column, so the first use must add it
    expect((await handleBooking(req(body()), env, NOW)).status).toBe(200)
    expect(rows(sqlite)[0]!.adult_confirmed_at).toBe(NOW.toISOString())
  })
})

// Release 1.4.6, fixes after audit P09-A2 / P09-B2. Each test was written to fail on 1.4.5 or on the first 1.4.6 commit.
describe('1.4.6 after audit: old page, names, retries, versions', () => {
  test('an old page (1.4.5, no 18-or-older box) is answered with a message it shows: the reload hint under the day and time', async () => {
    const { env } = makeEnv()
    const oldBody = body()
    delete (oldBody as Record<string, unknown>).adult // exactly what the 1.4.5 form sends
    const r = await handleBooking(req(oldBody), env, NOW)
    expect(r.status).toBe(422)
    const j = (await r.json()) as { error: string; fields: Record<string, string>; version: string }
    expect(j.error).toBe('validation')
    expect(j.fields.date).toMatch(/reload this page/i)
    expect(j.fields.adult).toContain('18 or older')
    expect(j.version).toBe(APP_VERSION)
  })
  test('the same visitor with a different capital letter or extra spaces in the name gets their own booking back', async () => {
    const { env, sqlite } = makeEnv()
    const first = (await (await handleBooking(req(body()), env, NOW)).json()) as { ref: string }
    const again = await handleBooking(req(body({ name: '  asha   VERMA ' })), env, NOW)
    expect(again.status).toBe(200)
    expect(((await again.json()) as { ref: string }).ref).toBe(first.ref)
    expect(rows(sqlite).length).toBe(1)
  })
  test('a retry with a changed project line is answered as saved-but-not-changed, and the saved line stays', async () => {
    const { env, sqlite } = makeEnv()
    await handleBooking(req(body()), env, NOW)
    const changed = (await (await handleBooking(req(body({ purpose: 'A different idea' })), env, NOW)).json()) as { ok: boolean; purpose_not_saved: boolean }
    expect(changed.ok).toBe(true)
    expect(changed.purpose_not_saved).toBe(true)
    expect(rows(sqlite)[0]!.purpose).toBe('Seed round for a farm-tech app')
    const same = (await (await handleBooking(req(body()), env, NOW)).json()) as { purpose_not_saved: boolean }
    expect(same.purpose_not_saved).toBe(false)
  })
  test('the availability answer and every booking answer say which release answered', async () => {
    const { env } = makeEnv()
    const av = (await (await handleAvailability(env, NOW)).json()) as { version: string }
    expect(av.version).toBe(APP_VERSION)
    const bad = (await (await handleBooking(req(body({ mobile: '1' })), env, NOW)).json()) as { version: string }
    expect(bad.version).toBe(APP_VERSION)
  })
  test('the release number in the shared code equals package.json, and a different server release asks for a reload', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
    expect(APP_VERSION).toBe(pkg.version)
    expect(newerVersionNotice(APP_VERSION)).toBe('')
    expect(newerVersionNotice(undefined)).toBe('')
    expect(newerVersionNotice('1.4.7')).toContain('reload')
  })
})

describe('1.4.6 after audit P09-A4: hints are never dropped; a stub mail is never "on its way"', () => {
  test('an old page with a wrong date too: the reload hint AND the date message are both shown under the day', async () => {
    const { env } = makeEnv()
    const oldBody = body({ date: '2026-01-01' })
    delete (oldBody as Record<string, unknown>).adult
    const j = (await (await handleBooking(req(oldBody), env, NOW)).json()) as { fields: Record<string, string> }
    expect(j.fields.date).toMatch(/reload this page/i)
    expect(j.fields.date).toContain('Please pick a date from the calendar.')
  })
  test('a booking with the mail switch on but only the local stub: it is saved and NOT said to be on its way', async () => {
    const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', MAIL_MODE: 'stub' })
    const j = (await (await handleBooking(req(body()), env, NOW)).json()) as { ok: boolean; mailed: boolean }
    expect(j.ok).toBe(true)
    expect(j.mailed).toBe(false)
    expect(rows(sqlite).length).toBe(1)
  })
})

// 1.4.6 after audit P09-B5 M5: the reload notice only when the SERVER is newer; a rollback shows nothing.
describe('1.4.6 B5-M5: a rollback to an older server does not say "newer version"', () => {
  test('the server is newer: the notice; the same or older: nothing', () => {
    expect(newerVersionNotice('1.4.7')).toContain('newer version')
    expect(newerVersionNotice('1.5.0')).toContain('newer version')
    expect(newerVersionNotice('2.0.0')).toContain('newer version')
    expect(newerVersionNotice(APP_VERSION)).toBe('')
    expect(newerVersionNotice('1.4.5')).toBe('') // rollback: the server is older than this page
    expect(newerVersionNotice('1.3.9')).toBe('')
    expect(newerVersionNotice(undefined)).toBe('')
    expect(newerVersionNotice('garbage')).toBe('')
  })
  test('numbers compare as numbers: 1.4.10 is newer than 1.4.9', () => {
    expect(compareVersions('1.4.10', '1.4.9')).toBe(1)
    expect(compareVersions('1.4.9', '1.4.10')).toBe(-1)
    expect(compareVersions('1.4.6', '1.4.6')).toBe(0)
    expect(newerVersionNotice('1.4.10')).toContain('newer version')
  })
  test('a booking answer from a 405 (wrong method) carries the release number too', async () => {
    const { onRequest } = await import('../functions/api/booking')
    const r = await (onRequest as unknown as () => Response)()
    expect(((await r.json()) as { version: string }).version).toBe(APP_VERSION)
  })
})


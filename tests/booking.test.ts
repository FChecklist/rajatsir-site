import { renderBookerMail } from '../functions/_lib/booking'
// 1st discussion (30-minute call) booking: date window (today+31 to today+61), India-time boundary, the one open slot, double-booking, input checks, rate limit.
import { describe, expect, test } from 'bun:test'
import { handleAvailability, handleBooking, BOOKINGS_PER_IP_PER_HOUR, BOOKINGS_PER_EMAIL_PER_DAY } from '../functions/_lib/booking'
import { addDays, inWindow, istToday, normaliseMobile, slotsForDay, validateBooking, windowDates, normaliseBooking } from '../src/shared/booking'
import { makeEnv } from './d1-shim'
import { mintSession, COOKIE } from '../functions/_lib/session'
import { BOOKING_OWNER } from '../functions/_lib/cf-mail'

const NOW = new Date('2026-11-28T10:00:00Z') // 15:30 in India, Saturday 28 Nov
const T = '2026-11-28'

const body = (over: Record<string, unknown> = {}) => ({
  date: addDays(T, 40),
  slot: '11:00',
  name: 'Asha Verma',
  mobile: '98765 43210',
  email: 'Asha@Startup.test',
  purpose: 'Seed round for a farm-tech app',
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
    expect(normaliseMobile('1234567')).toBe('')
    expect(normaliseMobile('98765')).toBe('')
    const e = validateBooking(normaliseBooking(body({ mobile: '12345', email: 'not-an-email', name: ' ' })), NOW)
    expect(Object.keys(e).sort()).toEqual(['email', 'mobile', 'name'])
  })
  test('the e-mail must be one plain address: commas, semicolons, angle brackets, spaces, quotes and a second @ are refused; ordinary addresses pass', () => {
    const bad = ['a@b.test,c@d.test', 'a@b.test;c@d.test', 'Asha <a@b.test>', 'a@b.test>', 'a b@c.test', 'a@b .test', '"a"@b.test', 'a@b@c.test', 'a@b.t', 'a(b)@c.test', 'a\\b@c.test']
    for (const m of bad) expect([m, 'email' in validateBooking(normaliseBooking(body({ email: m })), NOW)]).toEqual([m, true])
    for (const m of ['asha@startup.test', 'a.b+c@mail.example.co.in', 'o.neil@x.test', 'x_y-z@sub.domain.org']) expect([m, 'email' in validateBooking(normaliseBooking(body({ email: m })), NOW)]).toEqual([m, false])
  })
  test('owner answer 27 Dec 2026: Bangladesh mobiles in +880 and 880 forms, with or without the 0, are accepted and stored as +880', () => {
    for (const p of ['+8801712345678', '8801712345678', '+88001712345678', '88001712345678', '+880 1712-345678', '+880 01712 345678', '(+880) 1712 345678'])
      expect([p, normaliseMobile(p)]).toEqual([p, '+8801712345678'])
    for (const n of ['3', '4', '5', '6', '7', '8', '9']) {
      expect(normaliseMobile(`+8801${n}12345678`)).toBe(`+8801${n}12345678`)
      expect(validateBooking(normaliseBooking(body({ mobile: `+8801${n}12345678` })), NOW)).toEqual({})
    }
  })
  test('owner order 28 Dec 2026: a mobile from any country, with or without + and the country code, 8 to 15 digits', () => {
    for (const [p, stored] of [
      ['+44 7911 123456', '+447911123456'], ['+1 (415) 555-2671', '+14155552671'], ['+65 9123 4567', '+6591234567'],
      ['00971 50 123 4567', '+971501234567'], ['01712345678', '01712345678'], ['0412.345.678', '0412345678'], ['91234567', '91234567'],
    ]) {
      expect([p, normaliseMobile(p!)]).toEqual([p, stored])
      expect(validateBooking(normaliseBooking(body({ mobile: p })), NOW)).toEqual({})
    }
    for (const p of ['1234567', '1234567890123456', '+0 1712 345678', '98765abc10', '+91 12345 67890', '++44 7911 123456', '']) {
      expect([p, normaliseMobile(p)]).toEqual([p, ''])
    }
    const e = validateBooking(normaliseBooking(body({ mobile: '1234567' })), NOW)
    expect(e.mobile).toBe('Please enter a mobile number, 8 to 15 digits. You can start with + and your country code.')
  })

  test('Indian forms are unchanged, including numbers that begin 880', () => {
    for (const p of ['9876543210', '+919876543210', '919876543210', '09876543210']) expect(normaliseMobile(p)).toBe('9876543210')
    expect(normaliseMobile('8801712345')).toBe('8801712345')
    expect(normaliseMobile('+91 88017 12345')).toBe('8801712345')
    expect(normaliseMobile('5876543210')).toBe('5876543210')
  })
  test('purpose is optional', () => {
    expect(validateBooking(normaliseBooking(body({ purpose: '' })), NOW)).toEqual({})
  })
})

describe('availability and booking handler (real SQLite, real migration)', () => {
  test('the server takes a +880 mobile and stores it as +880; a too-short number is refused (422) and nothing is stored', async () => {
    const { env, sqlite } = makeEnv()
    expect((await handleBooking(req(body({ mobile: '0171234' })), env, NOW)).status).toBe(422)
    expect(rows(sqlite).length).toBe(0)
    expect((await handleBooking(req(body({ mobile: '+880 01712-345678' })), env, NOW)).status).toBe(200)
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

  test('two bookings arriving together: exactly one wins', async () => {
    const { env, sqlite } = makeEnv()
    const [a, b] = await Promise.all([handleBooking(req(body(), '198.51.100.1'), env, NOW), handleBooking(req(body({ name: 'Ravi Rao' }), '198.51.100.2'), env, NOW)])
    expect([a.status, b.status].sort()).toEqual([200, 409])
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

  test('edges are enforced by the server: today+30 refused, today+31 and today+61 accepted, today+62 refused; IST rollover moves the edge', async () => {
    const { env } = makeEnv()
    const ip = (n: number) => `198.51.100.${n}`
    expect((await handleBooking(req(body({ date: addDays(T, 30) }), ip(1)), env, NOW)).status).toBe(422)
    expect((await handleBooking(req(body({ date: addDays(T, 31) }), ip(2)), env, NOW)).status).toBe(200)
    expect((await handleBooking(req(body({ date: addDays(T, 61) }), ip(3)), env, NOW)).status).toBe(200)
    expect((await handleBooking(req(body({ date: addDays(T, 62) }), ip(4)), env, NOW)).status).toBe(422)
    const after = new Date('2026-11-28T18:30:00Z') // 29 Nov in India: 29 Dec is now today+30
    expect((await handleBooking(req(body({ date: '2026-12-29' }), ip(5)), env, after)).status).toBe(422)
    expect((await handleBooking(req(body({ date: '2026-12-30' }), ip(6)), env, after)).status).toBe(200)
    expect((await handleBooking(req(body({ date: '2027-01-29' }), ip(7)), env, after)).status).toBe(200) // new last day
  })

  test('one e-mail has a daily limit, even from different internet addresses (WO-28)', async () => {
    const { env } = makeEnv()
    for (let i = 0; i < BOOKINGS_PER_EMAIL_PER_DAY; i++) expect((await handleBooking(req(body({ date: addDays(T, 45 + i) }), `198.51.100.${i}`), env, NOW)).status).toBe(200)
    expect((await handleBooking(req(body({ date: addDays(T, 50) }), '198.51.100.9'), env, NOW)).status).toBe(429)
  })

  test('rate limit by IP: the 4th try in an hour is refused, another IP is fine', async () => {
    const { env } = makeEnv()
    for (let i = 0; i < BOOKINGS_PER_IP_PER_HOUR; i++) expect((await handleBooking(req(body({ date: addDays(T, 35 + i) })), env, NOW)).status).toBe(200)
    expect((await handleBooking(req(body({ date: addDays(T, 50) })), env, NOW)).status).toBe(429)
    expect((await handleBooking(req(body({ date: addDays(T, 50) }), '198.51.100.77'), env, NOW)).status).toBe(200)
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

  test('switch on: one confirmation to the booker (day, time, number, no "we") and one alert to the owner, and both are re-read from the outbox', async () => {
    const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    const r = await handleBooking(req(body()), env, NOW)
    const j = (await r.json()) as { ok: boolean; ref: string; mailed: boolean }
    expect(r.status).toBe(200)
    expect(j.mailed).toBe(true)
    const mails = outbox(sqlite)
    expect(mails.length).toBe(2)
    const [toBooker, toOwner] = [mails.find((m) => m.to_addr === 'asha@startup.test')!, mails.find((m) => m.to_addr === BOOKING_OWNER)!]
    expect(toBooker.subject).toBe('Your 1st discussion request with Rajat Sir is received')
    expect(toBooker.body).toContain('Dear Asha Verma,')
    expect(toBooker.body).toContain('Thank you. Your request for a 1st discussion (30 minutes) on')
    expect(toBooker.body).toContain('Rajat Sir will call you on 9876543210, on the day above, between 11:00 and 11:30 AM India time.')
    expect(toBooker.body).not.toMatch(/is booked|\bare booked\b/)
    expect(toBooker.body).toContain('11:00 to 11:30 AM India time, is received')
    expect(toBooker.body).not.toMatch(/Bangladesh/)
    expect(toBooker.body).toContain(`Your booking number is ${j.ref}.`)
    expect(toBooker.body).not.toContain('After that')
    expect(toBooker.body).not.toMatch(/office|confirm(s|ed|ation)?\s+(of\s+)?(your|the)\s+booking|booking\s+(is|was)\s+confirmed/i) // audit M1: no office, no promise of a later confirmation
    expect([...toBooker.body.matchAll(/Rajat Sir will call you/g)].length).toBe(1)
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
        expect(String(c.body.text).startsWith('\u0967\u0969\u096f\n\n')).toBe(true) // owner rule of 2 Dec: the mark is at the top of both parts
        expect(String(c.body.html)).toMatch(/<body><div [^>]*font-size:6px[^>]*>\u0967\u0969\u096f<\/div><div style="white-space:pre-wrap[^"]*">[^<]*<\/div><\/body><\/html>$/) // the message is one escaped text block, no other markup
      }
      const toBooker = s.seen.find((c) => (c.body.to as string[])[0] === 'asha@startup.test')!
      const toOwner = s.seen.find((c) => (c.body.to as string[])[0] === BOOKING_OWNER)!
      expect(toBooker.body.reply_to).toBe(BOOKING_OWNER) // replies land in the owner's inbox (the owner address is set in functions/_lib/cf-mail.ts)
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

  test('Cloudflare hangs: the booking answers within about 5 seconds (owner alert first, then the booker, each cut at 3 s), the booking is stored and the page is not told a confirmation went out', async () => {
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
      expect(took).toBeLessThan(7000) // ... but sequential sends (10 s) or the old 10 s limit would fail this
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

describe('RJS-03: the "will call you" promise follows a really sent owner alert', () => {
  const CF = { CLOUDFLARE_EMAIL_TOKEN: 'cf-test-token', CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef' }
  test('switch off: the answer says the owner was not alerted', async () => {
    const { env } = makeEnv()
    const j = (await (await handleBooking(req(body()), env, NOW)).json()) as { alerted: boolean }
    expect(j.alerted).toBe(false)
  })
  test('switch on: the answer says the owner was alerted', async () => {
    const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    const j = (await (await handleBooking(req(body()), env, NOW)).json()) as { alerted: boolean }
    expect(j.alerted).toBe(true)
  })
  test('owner-alert send failure: alerted is false and the booking is still saved', async () => {
    const real = globalThis.fetch
    globalThis.fetch = (async () => new Response('{}', { status: 500 })) as unknown as typeof fetch
    try {
      const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
      const r = await handleBooking(req(body()), env, NOW)
      expect(r.status).toBe(200)
      expect(((await r.json()) as { alerted: boolean }).alerted).toBe(false)
      expect(rows(sqlite).length).toBe(1)
    } finally {
      globalThis.fetch = real
    }
  })
  test('send throwing an exception: alerted is false and the booking is still saved', async () => {
    const real = globalThis.fetch
    globalThis.fetch = (async () => { throw new Error('network down') }) as unknown as typeof fetch
    try {
      const { env, sqlite } = makeEnv({ BOOKING_MAIL_LIVE: '1', ...CF })
      const r = await handleBooking(req(body()), env, NOW)
      expect(r.status).toBe(200)
      expect(((await r.json()) as { alerted: boolean }).alerted).toBe(false)
      expect(rows(sqlite).length).toBe(1)
    } finally {
      globalThis.fetch = real
    }
  })
  test('the booker e-mail promises a call only when the owner was alerted', () => {
    const v = { date: '2027-02-01', slot: '11:00', name: 'A', mobile: '9876543210', email: 'a@startup.test', purpose: '' }
    expect(renderBookerMail(v, 'R1', true).text).toContain('Rajat Sir will call you')
    expect(renderBookerMail(v, 'R1', false).text).not.toContain('will call')
    expect(renderBookerMail(v, 'R1', false).text).toContain('To follow up, write to')
  })
  test('the success card shows the call promise only when alerted', async () => {
    const src = await Bun.file('src/components/CallBooking.tsx').text()
    expect(src).toMatch(/done\.alerted \? \(\s*<p>Your booking number is <b>\{done\.ref\}<\/b>\. Rajat Sir will call you/)
  })
})

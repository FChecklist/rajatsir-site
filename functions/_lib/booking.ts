/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the 1st discussion booking API. 1.4.6 (audit P09-A1): (F02) a booking that was saved but whose answer was lost is
 * answered with that same booking, not with "day just taken"; (F03) the "18 or older" tick is required and its time is stored.
 */
// 1st discussion (30-minute call) booking, no payment taken here: GET /api/booking (which days are open) and POST /api/booking (take the 11:00 slot).
// The rules live in src/shared/booking.ts (same code as the browser). The booking is stored first.
// v1.4.0 (RS-3): after it is stored, a confirmation e-mail goes to the booker and an alert to the owner, through Cloudflare Email Sending (functions/_lib/cf-mail.ts), not Resend.
// SWITCH: nothing is e-mailed unless the secret BOOKING_MAIL_LIVE is exactly "1" (and the two Cloudflare secrets CLOUDFLARE_EMAIL_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set). Off by default; the owner turns it on.
// A mail problem never undoes or fails a booking. Nothing is texted from here.
import type { Env } from './env'
import { hashIp } from './security'
import { sessionMatches } from './session'
import { hit } from './db'
import { ensureSchema, fillCapKeys } from './schema'
import { BOOKING_OWNER, sendCloudflareMail } from './cf-mail'
import { CONTACT } from '../../src/content/site'
import { capKey } from '../../src/shared/cap-key'
import { readLimited } from './body'
import {
  APP_VERSION,
  OLD_PAGE_HINT,
  OPEN_SLOT,
  istToday,
  normaliseBooking,
  normaliseMobile,
  prettyDate,
  slotsForDay,
  validateBooking,
  windowDates,
  type BookingInput,
} from '../../src/shared/booking'

export const BOOKINGS_PER_IP_PER_HOUR = 3
export const BOOKINGS_PER_DAY_GLOBAL = 100
/** Open (today or later) bookings one verified e-mail address may hold at once (audit P09-A6 MAJOR-2, P09-B6 MAJOR-1). */
export const OPEN_BOOKINGS_PER_EMAIL = 2

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify({ version: APP_VERSION, ...(body as object) }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })

/** The confirmation the booker gets. Plain text; no "we"; the booking number is the same one shown on the screen. */
export function renderBookerMail(v: BookingInput, ref: string, ownerAlerted: boolean): { subject: string; text: string } {
  // The call promise is made only when the owner's alert really went out (audit P09-A9 M-1). Otherwise the mail says the request is saved.
  const promise = ownerAlerted
    ? [`Rajat Sir will call you on ${normaliseMobile(v.mobile)}, on the day above, between 11:00 and 11:30 AM India time.`, 'Please keep your phone with you at that time.']
    : ['Your request is saved. Please also write to Rajat Sir with your booking number, on WhatsApp or by e-mail, so that he knows to expect your call.']
  const lines = [
    `Dear ${v.name},`,
    '',
    `Thank you. Your request for a 1st discussion (30 minutes) on ${prettyDate(v.date)}, 11:00 to 11:30 AM India time (11:30 AM in Bangladesh), is received.`,
    ...promise,
    `Your booking number is ${ref}.`,
    '',
    'No payment has been taken.',
    `Questions: reply to this e-mail or write on WhatsApp, ${CONTACT.phoneDisplay}.`,
    '',
    'Rajat Sir, Startup Coach',
  ]
  return { subject: 'Your 1st discussion request with Rajat Sir is received', text: lines.join('\n') }
}

/** The alert the owner gets, so the owner no longer has to read the database by hand. */
export function renderOwnerBookingMail(v: BookingInput, ref: string): { subject: string; text: string } {
  const lines = [
    `New 1st discussion (booking number ${ref})`,
    '',
    `Day: ${prettyDate(v.date)}, 11:00 to 11:30 AM India time`,
    `Name: ${v.name}`,
    `Mobile: ${normaliseMobile(v.mobile)}`,
    `E-mail: ${v.email}`,
    `Project: ${v.purpose || '-'}`,
  ]
  return { subject: `New 1st discussion: ${v.date} - ${v.name}`, text: lines.join('\n') }
}

/**
 * Sends the two booking e-mails when, and only when, the owner has switched them on. Returns true when the booker's confirmation really went out
 * (so the page can say "a confirmation is on its way" only when it is true). Never throws.
 */
export async function sendBookingMails(env: Env, v: BookingInput, ref: string, now: Date): Promise<{ booker: boolean; owner: boolean }> {
  if (env.BOOKING_MAIL_LIVE !== '1') return { booker: false, owner: false }
  // The owner's alert is sent FIRST, so the booker's mail can say whether a call is promised (audit P09-A9 M-1). Each send gives up after 5 seconds
  // (cf-mail.ts), so the booking answer waits at most about 10 seconds when both are slow. Both are awaited: "on its way" is said only when it really was sent.
  let owner = false
  try {
    const m = renderOwnerBookingMail(v, ref)
    owner = (await sendCloudflareMail(env, BOOKING_OWNER, m.subject, m.text, v.email, now)) === 'sent'
  } catch {
    owner = false // the owner can still read the booking in the database
  }
  let booker = false
  try {
    const m = renderBookerMail(v, ref, owner)
    // Only a real send counts. A local stub (MAIL_MODE=stub) writes to the outbox table and is never said to be "on its way" (audit P09-A4 F-A4-05).
    booker = (await sendCloudflareMail(env, v.email, m.subject, m.text, BOOKING_OWNER, now)) === 'sent'
  } catch {
    booker = false
  }
  return { booker, owner }
}

/**
 * The slot is already in the database. If it is THIS booker's booking (same name, mobile and verified e-mail), the earlier answer was
 * most likely lost on a weak connection, so we answer with that booking and say nothing is wrong. Anyone else gets "slot taken".
 * If the row cannot be read back, we give a neutral message, because we cannot say the day is taken.
 */
async function answerTakenSlot(env: Env, v: BookingInput): Promise<Response> {
  const row = await env.DB.prepare('SELECT id, name, mobile, email, purpose FROM call_bookings WHERE slot_date = ?1 AND slot_time = ?2')
    .bind(v.date, OPEN_SLOT)
    .first<{ id: string; name: string; mobile: string; email: string; purpose: string }>()
  // Name is compared without capitals and without extra spaces, so "asha verma" and "Asha Verma" are the same visitor.
  const sameName = !!row && row.name.trim().toLowerCase().replace(/\s+/g, ' ') === v.name.trim().toLowerCase().replace(/\s+/g, ' ')
  const sameBooker = !!row && row.email === v.email && sameName && row.mobile === normaliseMobile(v.mobile)
  if (row && sameBooker) {
    // A retry cannot change the saved booking. If the project line is different, it is not saved, and we say so.
    const purposeNotSaved = (row as { purpose?: string }).purpose !== v.purpose
    return json(200, { ok: true, ref: row.id.slice(0, 8).toUpperCase(), date: v.date, slot: OPEN_SLOT, mailed: false, again: true, purpose_not_saved: purposeNotSaved, owner_alerted: false })
  }
  if (row) return json(409, { ok: false, error: 'slot_taken' })
  return json(409, { ok: false, error: 'try_again' })
}

/** Availability for the whole 32-day window. Reads only dates and slot keys, never a visitor's details. */
export async function handleAvailability(env: Env, now: Date = new Date()): Promise<Response> {
  await ensureSchema(env)
  const dates = windowDates(now)
  const rows = await env.DB.prepare('SELECT slot_date, slot_time FROM call_bookings WHERE slot_date >= ?1 AND slot_date <= ?2')
    .bind(dates[0], dates[dates.length - 1])
    .all<{ slot_date: string; slot_time: string }>()
  const taken = new Map<string, string[]>()
  for (const r of rows.results ?? []) taken.set(r.slot_date, [...(taken.get(r.slot_date) ?? []), r.slot_time])
  return json(200, {
    ok: true,
    today: istToday(now),
    days: dates.map((date) => ({ date, slots: slotsForDay(date, taken.get(date) ?? []) })),
  })
}

export async function handleBooking(request: Request, env: Env, now: Date = new Date()): Promise<Response> {
  const ct = request.headers.get('content-type') ?? ''
  if (!ct.includes('application/json')) return json(415, { ok: false, error: 'unsupported_media_type' })
  if (Number(request.headers.get('content-length') ?? '0') > 5_000) return json(413, { ok: false, error: 'too_large' })

  // The size of the bytes actually read is checked too: a request can be large without a Content-Length header (audit P09-A8).
  const text = await readLimited(request, 5_000)
  if (text === null) return json(413, { ok: false, error: 'too_large' })
  let raw: Record<string, unknown>
  try {
    const parsed = JSON.parse(text) as unknown
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('shape')
    raw = parsed as Record<string, unknown>
  } catch {
    return json(400, { ok: false, error: 'bad_json' })
  }
  // Honeypot: a real visitor never sees this box. Pretend success so bots learn nothing.
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return json(200, { ok: true })

  const v = normaliseBooking(raw)
  const errors = validateBooking(v, now)
  // A page from before 1.4.6 has no 18-or-older box and does not show that field's message. It does show a message under the day and time,
  // so the 18-or-older message is also put there, telling the visitor to reload.
  // The hint is put in front of any date message, so it is never dropped (audit P09-A4 F-A4-03).
  if (errors.adult) errors.date = errors.date ? `${OLD_PAGE_HINT} ${errors.date}` : OLD_PAGE_HINT
  if (Object.keys(errors).length) return json(422, { ok: false, error: 'validation', fields: errors })
  // Only an e-mail address verified in this browser (6-digit code or sign-in link, after the bot check) may book.
  // This stops anyone sending confirmation or alert mail to a stranger's address, and stops the daily booking quota being used up by bots.
  if (!(await sessionMatches(env.AUTH_SECRET, request, v.email, now.getTime()))) {
    return json(401, { ok: false, error: 'email-not-verified' })
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? '0.0.0.0'
  let ipHash: string
  try {
    ipHash = await hashIp(env, ip, now)
  } catch {
    return json(500, { ok: false, error: 'misconfigured' })
  }

  await ensureSchema(env)
  const nowMs = now.getTime()
  const perIp = await hit(env, `ip:call:${ipHash}`, 3600, nowMs)
  const perDay = await hit(env, 'form:call', 86400, nowMs)
  if (perIp > BOOKINGS_PER_IP_PER_HOUR || perDay > BOOKINGS_PER_DAY_GLOBAL) {
    return json(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': '3600' })
  }

  // One verified e-mail may hold only a few open bookings. The count and the insert are ONE statement (INSERT ... SELECT ... WHERE count < cap),
  // so two requests arriving together cannot both pass the cap (audit P09-B7 F-B7-01). The slot being asked for is left out of the count,
  // so a repeat of THIS booking is still answered as before.
  // Legacy rows that still have no key are given one before the count (audit P09-A9 m-1).
  await fillCapKeys(env, 'call_bookings')
  const id = crypto.randomUUID()
  const ts = now.toISOString()
  let saved = 0
  try {
    // One atomic insert. The UNIQUE (slot_date, slot_time) key rejects a second booking of the same slot.
    // adult_confirmed_at is the time the server RECEIVED this request. The tick itself happens in the browser and is not sent as a time,
    // so this column is not the moment of the tick. It is the receipt time of the request that carried the tick (the Terms say adults only).
    const r = await env.DB.prepare(
      `INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at, adult_confirmed_at, cap_key)
       SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11
       WHERE (SELECT COUNT(*) FROM call_bookings WHERE (cap_key = ?11 OR (cap_key = '' AND email = ?6)) AND slot_date >= ?12 AND NOT (slot_date = ?2 AND slot_time = ?3)) < ?13`,
    )
      .bind(id, v.date, OPEN_SLOT, v.name, normaliseMobile(v.mobile), v.email, v.purpose, ipHash, ts, ts, capKey(v.email), istToday(now), OPEN_BOOKINGS_PER_EMAIL)
      .run()
    saved = r?.meta?.changes ?? 0
  } catch (e) {
    if (/UNIQUE|constraint/i.test(String((e as Error)?.message ?? e))) return answerTakenSlot(env, v)
    throw e
  }
  if (saved === 0) {
    // Nothing was written: either the slot is already taken (a repeat, or another person) or this e-mail has its open bookings.
    const taken = await env.DB.prepare('SELECT id FROM call_bookings WHERE slot_date = ?1 AND slot_time = ?2').bind(v.date, OPEN_SLOT).first<{ id: string }>()
    if (taken) return answerTakenSlot(env, v)
    return json(429, { ok: false, error: 'too_many_open' })
  }
  const ref = id.slice(0, 8).toUpperCase()
  const mails = await sendBookingMails(env, v, ref, now)
  // owner_alerted: the owner's alert really went out. The page says "Rajat Sir will call you" only when this is true (audit P09-A8 MAJ-1).
  return json(200, { ok: true, ref, date: v.date, slot: OPEN_SLOT, mailed: mails.booker, owner_alerted: mails.owner })
}

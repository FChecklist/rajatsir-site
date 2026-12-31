// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
// 1st discussion (30-minute call) booking, no payment taken here: GET /api/booking (which days are open) and POST /api/booking (take the 11:00 slot).
// The rules live in src/shared/booking.ts (same code as the browser). The booking is stored first.
// v1.4.0 (RS-3): after it is stored, a confirmation e-mail goes to the booker and an alert to the owner, through Cloudflare Email Sending (functions/_lib/cf-mail.ts), not Resend.
// SWITCH: nothing is e-mailed unless the secret BOOKING_MAIL_LIVE is exactly "1" (and the two Cloudflare secrets CLOUDFLARE_EMAIL_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set). Off by default; the owner turns it on.
// A mail problem never undoes or fails a booking. Nothing is texted from here.
import type { Env } from './env'
import { hashIp } from './security'
import { sessionMatches } from './session'
import { hit } from './db'
import { ensureSchema } from './schema'
import { readLimited } from './body'
import { BOOKING_OWNER, sendCloudflareMail } from './cf-mail'
import {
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
// WO-28 abuse limit: one verified e-mail may make only this many booking tries a day, even from changing internet addresses.
export const BOOKINGS_PER_EMAIL_PER_DAY = 5

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })

/** The confirmation the booker gets. Plain text; no "we"; the booking number is the same one shown on the screen. */
export function renderBookerMail(v: BookingInput, ref: string): { subject: string; text: string } {
  const lines = [
    `Dear ${v.name},`,
    '',
    `Thank you. Your request for a 1st discussion (30 minutes) on ${prettyDate(v.date)}, 11:00 to 11:30 AM India time, is received.`,
    `Rajat Sir will call you on ${normaliseMobile(v.mobile)}, on the day above, between 11:00 and 11:30 AM India time.`,
    `Your booking number is ${ref}.`,
    'Please keep your phone with you at that time.',
    '',
    'No payment has been taken.',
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
  // Both mails are started together and each gives up after 5 seconds (cf-mail.ts), so the booking answer waits 5 seconds at most.
  // They are awaited, not sent after the answer: the page may say "a confirmation is on its way" only if Cloudflare really accepted it, and that is known only after the send.
  const toBooker = (async () => {
    try {
      const m = renderBookerMail(v, ref)
      const r = await sendCloudflareMail(env, v.email, m.subject, m.text, BOOKING_OWNER, now)
      // RJS-12: only a message Cloudflare accepted counts. A local test row ('stub') is not on its way to anyone.
      return r === 'sent'
    } catch {
      return false
    }
  })()
  const toOwner = (async () => {
    try {
      const m = renderOwnerBookingMail(v, ref)
      const r = await sendCloudflareMail(env, BOOKING_OWNER, m.subject, m.text, v.email, now)
      return r === 'sent'
    } catch {
      /* the owner can still read the booking in the database */
      return false
    }
  })()
  // Both answers go back: the page may promise a call only when the owner was really alerted.
  const [booker, owner] = await Promise.all([toBooker, toOwner])
  return { booker, owner }
}

/**
 * A booking that was saved but whose answer was lost: the same verified visitor sends the same day, name and mobile again.
 * They get the saved booking number back: no second row and no second e-mail. A changed project line is not saved, and the answer says so.
 */
async function savedBooking(env: Env, v: BookingInput): Promise<Response | null> {
  const row = await env.DB.prepare('SELECT id, purpose FROM call_bookings WHERE slot_date=?1 AND slot_time=?2 AND email=?3 AND name=?4 AND mobile=?5')
    .bind(v.date, OPEN_SLOT, v.email, v.name, normaliseMobile(v.mobile))
    .first<{ id: string; purpose: string }>()
  if (!row) return null
  return json(200, { ok: true, ref: row.id.slice(0, 8).toUpperCase(), date: v.date, slot: OPEN_SLOT, mailed: false, alerted: false, repeat: true, purpose_unchanged: row.purpose !== v.purpose })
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

  let raw: Record<string, unknown>
  const bodyText = await readLimited(request, 5_000)
  if (bodyText === null) return json(413, { ok: false, error: 'too_large' })
  try {
    const parsed: unknown = JSON.parse(bodyText)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('shape')
    raw = parsed as Record<string, unknown>
  } catch {
    return json(400, { ok: false, error: 'bad_json' })
  }
  // Honeypot: a real visitor never sees this box. Pretend success so bots learn nothing.
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return json(200, { ok: true })

  const v = normaliseBooking(raw)
  const errors = validateBooking(v, now)
  if (Object.keys(errors).length) return json(422, { ok: false, error: 'validation', fields: errors })
  // Only an e-mail address verified in this browser (6-digit code or sign-in link, after the bot check) may book.
  // This stops anyone sending confirmation or alert mail to a stranger's address, and stops the daily booking quota being used up by bots.
  if (!(await sessionMatches(env.AUTH_SECRET, request, v.email, now.getTime()))) {
    return json(401, { ok: false, error: 'email-not-verified' })
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? '0.0.0.0'
  let ipHash: string
  let emailHash: string // a code made from the e-mail address; the counter never holds the address itself
  try {
    ipHash = await hashIp(env, ip, now)
    emailHash = await hashIp(env, v.email, now)
  } catch {
    return json(500, { ok: false, error: 'misconfigured' })
  }

  await ensureSchema(env)
  // Looked up before the limits are counted, so asking again for a saved booking is never refused.
  const already = await savedBooking(env, v)
  if (already) return already

  const nowMs = now.getTime()
  const perIp = await hit(env, `ip:call:${ipHash}`, 3600, nowMs)
  const perEmail = await hit(env, `email:call:${emailHash}`, 86400, nowMs)
  // RJS-14: the site-wide daily limit counts bookings really saved in the last 24 hours, not tries,
  // so refused or repeated tries by some visitors cannot close booking for everyone else.
  const saved = await env.DB.prepare('SELECT COUNT(*) AS n FROM call_bookings WHERE created_at > ?1')
    .bind(new Date(nowMs - 86_400_000).toISOString())
    .first<{ n: number }>()
  if (perEmail > BOOKINGS_PER_EMAIL_PER_DAY || perIp > BOOKINGS_PER_IP_PER_HOUR || (saved?.n ?? 0) >= BOOKINGS_PER_DAY_GLOBAL) {
    return json(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': '3600' })
  }

  const id = crypto.randomUUID()
  try {
    // One atomic insert. The UNIQUE (slot_date, slot_time) key rejects a second booking of the same slot.
    await env.DB.prepare(
      `INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at)
       VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`,
    )
      .bind(id, v.date, OPEN_SLOT, v.name, normaliseMobile(v.mobile), v.email, v.purpose, ipHash, now.toISOString())
      .run()
  } catch (e) {
    // The same request sent twice at once: the second one gets the booking the first one saved.
    if (/UNIQUE|constraint/i.test(String((e as Error)?.message ?? e))) return (await savedBooking(env, v)) ?? json(409, { ok: false, error: 'slot_taken' })
    throw e
  }
  const ref = id.slice(0, 8).toUpperCase()
  const sent = await sendBookingMails(env, v, ref, now)
  return json(200, { ok: true, ref, date: v.date, slot: OPEN_SLOT, mailed: sent.booker, alerted: sent.owner })
}

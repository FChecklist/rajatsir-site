// 1st discussion (30-minute call) booking, no payment taken here: GET /api/booking (which days are open) and POST /api/booking (take the 11:00 slot).
// The rules live in src/shared/booking.ts (same code as the browser). Nothing is e-mailed or texted from here:
// the booking is only stored, and the owner reads it from the database (see docs/CHANGELOG.md, v1.1.0).
import type { Env } from './env'
import { hashIp } from './security'
import { hit } from './db'
import { ensureSchema } from './schema'
import {
  OPEN_SLOT,
  istToday,
  normaliseBooking,
  normaliseMobile,
  slotsForDay,
  validateBooking,
  windowDates,
} from '../../src/shared/booking'

export const BOOKINGS_PER_IP_PER_HOUR = 3
export const BOOKINGS_PER_DAY_GLOBAL = 100

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })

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
  try {
    const parsed = await request.json()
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
    if (/UNIQUE|constraint/i.test(String((e as Error)?.message ?? e))) return json(409, { ok: false, error: 'slot_taken' })
    throw e
  }
  return json(200, { ok: true, ref: id.slice(0, 8).toUpperCase(), date: v.date, slot: OPEN_SLOT })
}

// Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
// Purpose: online payment for the first 30-minute discussion, through IT Services by Rajat Agarwal. SWITCHED OFF.
//
// How it works: the visitor books (no payment needed to book), then this server asks IT Services to open one order for that booking,
// the payment window opens inside the IT Services page, and this server asks IT Services whether the money really arrived before
// marking the booking paid. This website holds no payment-company key and never calls the payment company itself.
//
// It fails closed. A new order needs ALL of: TERMS_ALLOW_PAYMENT (in the code), DISCUSSION_PAY_LIVE exactly "1", PAY_SERVICE_KEY,
// AUTH_SECRET and IP_SALT_SECRET. Anything missing: no order, no database write, no outside call.
import type { Env } from './env'
import { hashIp } from './security'
import { sessionMatches } from './session'
import { hit } from './db'
import { ensureSchema } from './schema'
import { istToday } from '../../src/shared/booking'
import { DISCUSSION_PRICE, TERMS_ALLOW_PAYMENT, currencyForCountry, type Currency } from '../../src/shared/discussion-price'

export type PayEnv = Env & {
  /** The owner's switch. Only the exact value "1" counts; unset means off. */
  DISCUSSION_PAY_LIVE?: string
  /** This website's key at IT Services (a Pages secret; the value is never in the code). */
  PAY_SERVICE_KEY?: string
  PAY_SERVICE_URL?: string
}

/** The name under which IT Services already knows this website (its ledger and its site key). */
export const PAY_SITE = 'rajat-agarwal-startup-coach.pages.dev'
export const ORDERS_PER_EMAIL_PER_HOUR = 6

/** Tests pass `termsAllow`; the live routes pass nothing, so the constant in the code decides. */
export interface Gate { termsAllow?: boolean; now?: Date }

export const payOpen = (env: PayEnv, gate: Gate = {}): boolean =>
  (gate.termsAllow ?? TERMS_ALLOW_PAYMENT) && env.DISCUSSION_PAY_LIVE === '1' && !!env.PAY_SERVICE_KEY && !!env.AUTH_SECRET && !!env.IP_SALT_SECRET

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const OFF = () => json(503, { ok: false, error: 'payment_off' })

/** The visitor's country as Cloudflare tells it. null = cannot be told. It is only the starting choice; the payer's own choice wins. */
export function visitorCountry(request: Request): string | null {
  const c = String((request as unknown as { cf?: { country?: string } }).cf?.country || request.headers.get('cf-ipcountry') || '').trim().toUpperCase()
  return /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : null
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null
  try {
    const text = await request.text()
    if (text.length > 2_000) return null
    const v = JSON.parse(text)
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
  } catch {
    return null
  }
}
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** One call to IT Services. null = it could not be reached or gave no readable answer. Gives up after 10 seconds. */
async function central(env: PayEnv, path: string, body: unknown): Promise<{ status: number; j: Record<string, unknown> } | null> {
  const base = (env.PAY_SERVICE_URL ?? 'https://itservices-rajat-agarwal.pages.dev').replace(/\/+$/, '')
  try {
    const r = await fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-site-key': env.PAY_SERVICE_KEY! },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    const j = (await r.json()) as Record<string, unknown>
    return j && typeof j === 'object' ? { status: r.status, j } : null
  } catch {
    return null
  }
}

/** The same table as migrations/0007_call_payments.sql, made on first use and only once payment is switched on. */
export const CALL_PAYMENTS_SQL = `CREATE TABLE IF NOT EXISTS call_payments (
  booking_id TEXT NOT NULL PRIMARY KEY,
  currency TEXT NOT NULL CHECK (currency IN ('INR','USD')),
  amount_minor INTEGER NOT NULL,
  order_id TEXT NOT NULL UNIQUE,
  key_id TEXT NOT NULL,
  payment_id TEXT,
  signature TEXT,
  reported_at TEXT,
  paid_by TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
)`

export interface PayRow {
  booking_id: string
  currency: Currency
  amount_minor: number
  order_id: string
  key_id: string
  payment_id: string | null
  signature: string | null
  reported_at: string | null
  paid_at: string | null
}

type Answer = 'paid' | 'failed' | 'rejected' | 'accepted' | 'unreachable'

/**
 * Asks IT Services about one reported payment (order, payment id, signature).
 * 'paid': a matching paid answer; recorded. 'failed': the payment itself failed. 'rejected': IT Services says the proof is not genuine.
 * 'accepted': it took the proof but the money is not yet confirmed. 'unreachable': no usable answer, so nothing is known about the proof.
 * A stored report is cleared only if it is the very one that failed or was rejected.
 */
async function askCentral(env: PayEnv, row: PayRow, paymentId: string, signature: string, now: Date): Promise<Answer> {
  const r = await central(env, '/api/pay/verify', { site: PAY_SITE, razorpay_order_id: row.order_id, razorpay_payment_id: paymentId, razorpay_signature: signature })
  if (!r) return 'unreachable'
  const clear = () =>
    env.DB.prepare('UPDATE call_payments SET payment_id = NULL, signature = NULL, reported_at = NULL WHERE order_id = ?1 AND payment_id = ?2 AND signature = ?3 AND paid_at IS NULL')
      .bind(row.order_id, paymentId, signature)
      .run()
  if (r.status === 400 && (r.j.error === 'bad signature' || r.j.error === 'bad ids')) {
    await clear()
    return 'rejected'
  }
  const v = r.j
  if (r.status !== 200 || v.ok !== true || v.razorpay_order_id !== row.order_id) return 'unreachable'
  if (v.paid !== true) {
    if (v.status !== 'failed') return 'accepted'
    await clear()
    return 'failed'
  }
  if (v.amount_minor !== row.amount_minor || v.currency !== row.currency) return 'accepted'
  await env.DB.prepare("UPDATE call_payments SET payment_id = ?1, signature = ?2, paid_at = ?3, paid_by = 'it-services' WHERE order_id = ?4 AND paid_at IS NULL")
    .bind(paymentId, signature, now.toISOString(), row.order_id)
    .run()
  return 'paid'
}

/**
 * Checks the report already on file. 'paid' only on a matching answer. 'failed': the report was cleared (the payment failed or the proof
 * was not genuine), so the booking may be paid again on the same order. 'pending': no clear answer yet; no new payment is offered.
 */
export async function confirmPayment(env: PayEnv, row: PayRow, now: Date): Promise<'paid' | 'failed' | 'pending'> {
  if (row.paid_at) return 'paid'
  if (!env.PAY_SERVICE_KEY || !row.payment_id || !row.signature) return 'pending'
  const a = await askCentral(env, row, row.payment_id, row.signature, now)
  return a === 'paid' ? 'paid' : a === 'failed' || a === 'rejected' ? 'failed' : 'pending'
}

/** GET: tells the page whether to offer payment at all. Reads nothing from the database. */
export function handleStatus(request: Request, env: PayEnv, gate: Gate = {}): Response {
  return payOpen(env, gate) ? json(200, { ok: true, on: true, country: visitorCountry(request) }) : json(200, { ok: true, on: false })
}

/** POST {ref, email, country?}: opens (or gives back) the order for one booking of the signed-in e-mail address. */
export async function handleOrder(request: Request, env: PayEnv, gate: Gate = {}): Promise<Response> {
  if (!payOpen(env, gate)) return OFF()
  const now = gate.now ?? new Date()
  const b = await readBody(request)
  if (!b) return json(400, { ok: false, error: 'bad_request' })
  const ref = str(b.ref).toUpperCase()
  const email = str(b.email).toLowerCase()
  if (!/^[0-9A-F]{8}$/.test(ref) || !email) return json(422, { ok: false, error: 'validation' })
  if (!(await sessionMatches(env.AUTH_SECRET, request, email, now.getTime()))) return json(401, { ok: false, error: 'email-not-verified' })

  // Which money: the payer's own choice of country, else what Cloudflare says. The amount comes from the code only.
  const chosen = str(b.country).toUpperCase()
  const country = /^[A-Z]{2}$/.test(chosen) ? chosen : visitorCountry(request)
  if (!country) return json(422, { ok: false, error: 'country_required' })
  const currency = currencyForCountry(country)
  const { amountMinor } = DISCUSSION_PRICE[currency]

  await ensureSchema(env)
  if ((await hit(env, `email:pay:${await hashIp(env, email, now)}`, 3600, now.getTime())) > ORDERS_PER_EMAIL_PER_HOUR) return json(429, { ok: false, error: 'rate_limited' })
  const booking = await env.DB.prepare('SELECT id, name, mobile FROM call_bookings WHERE email = ?1 AND upper(substr(id, 1, 8)) = ?2 AND slot_date >= ?3')
    .bind(email, ref, istToday(now))
    .first<{ id: string; name: string; mobile: string }>()
  if (!booking) return json(404, { ok: false, error: 'booking_not_found' })

  await env.DB.prepare(CALL_PAYMENTS_SQL).run()
  const find = () => env.DB.prepare('SELECT * FROM call_payments WHERE booking_id = ?1').bind(booking.id).first<PayRow>()
  let row = await find()
  if (!row) {
    const r = await central(env, '/api/pay/order', {
      site: PAY_SITE,
      product: 'startup_coach',
      plan: 'first_discussion',
      amount_minor: amountMinor,
      currency,
      payment_ref: `DISC-${ref}`,
      payer_email: email,
      payer_phone: booking.mobile,
    })
    const o = r && r.status === 200 && r.j.ok === true ? r.j : null
    // Trust the order only if IT Services repeats exactly the amount and money that were asked for.
    if (!o || typeof o.orderId !== 'string' || typeof o.keyId !== 'string' || o.amount_minor !== amountMinor || o.currency !== currency) {
      return json(502, { ok: false, error: 'payment_unavailable' })
    }
    // One order per booking. If another request stored its order first, that one stays and this one is never shown to anybody.
    await env.DB.prepare('INSERT OR IGNORE INTO call_payments (booking_id, currency, amount_minor, order_id, key_id, created_at) VALUES (?1,?2,?3,?4,?5,?6)')
      .bind(booking.id, currency, amountMinor, o.orderId, o.keyId, now.toISOString())
      .run()
    row = await find()
    if (!row) return json(502, { ok: false, error: 'payment_unavailable' })
  }
  if (row.paid_at) return json(409, { ok: false, error: 'already_paid' })
  // A payment was reported for this booking and is not yet confirmed: check it again, and offer no second payment meanwhile.
  if (row.payment_id) {
    const state = await confirmPayment(env, row, now)
    if (state === 'paid') return json(409, { ok: false, error: 'already_paid' })
    if (state === 'pending') return json(409, { ok: false, error: 'payment_pending' })
  }
  // The money of a booking is fixed by its first order, so a changed choice can never open a second one.
  if (row.currency !== currency) return json(409, { ok: false, error: 'currency_locked', currency: row.currency })
  return json(200, { ok: true, keyId: row.key_id, orderId: row.order_id, amount: row.amount_minor, currency: row.currency, prefill: { name: booking.name, email, contact: booking.mobile } })
}

/**
 * POST {razorpay_order_id, razorpay_payment_id, razorpay_signature}: asks IT Services what really happened and marks the booking paid.
 * It opens no order. It stays usable if the switch is turned off again, so money already paid is still recorded; with no order on file
 * (the case while payment has never been on) it makes no outside call.
 */
export async function handleVerify(request: Request, env: PayEnv, gate: Gate = {}): Promise<Response> {
  if (!env.PAY_SERVICE_KEY) return OFF()
  const b = await readBody(request)
  const orderId = str(b?.razorpay_order_id)
  const paymentId = str(b?.razorpay_payment_id)
  const signature = str(b?.razorpay_signature)
  if (!/^order_\w+$/.test(orderId) || !/^pay_\w+$/.test(paymentId) || !/^[0-9a-f]{64}$/i.test(signature)) return json(400, { ok: false, error: 'bad_request' })
  let row: PayRow | null = null
  try {
    row = await env.DB.prepare('SELECT * FROM call_payments WHERE order_id = ?1').bind(orderId).first<PayRow>()
  } catch {
    row = null // the table does not exist: nothing was ever ordered
  }
  if (!row) return json(404, { ok: false, error: 'unknown_order' })
  if (row.paid_at) return json(200, { ok: true, paid: true })
  const now = gate.now ?? new Date()
  // Ask first, keep afterwards: this address needs no sign-in, so an unchecked report must not be able to lock or overwrite a booking.
  const answer = await askCentral(env, row, paymentId, signature, now)
  if (answer === 'paid') return json(200, { ok: true, paid: true })
  if (answer === 'failed') return json(409, { ok: false, error: 'payment_failed' })
  if (answer === 'rejected') return json(400, { ok: false, error: 'not_confirmed' })
  const keep = (onlyIfNone: boolean) =>
    env.DB.prepare(`UPDATE call_payments SET payment_id = ?1, signature = ?2, reported_at = ?3 WHERE order_id = ?4 AND paid_at IS NULL${onlyIfNone ? ' AND payment_id IS NULL' : ''}`)
      .bind(paymentId, signature, now.toISOString(), orderId)
      .run()
  if (answer === 'accepted') await keep(false)
  else {
    // IT Services could not be asked. Keep the report for a later check only from the signed-in person who made the booking,
    // and never in place of one already on file.
    const booking = await env.DB.prepare('SELECT email FROM call_bookings WHERE id = ?1').bind(row.booking_id).first<{ email: string }>()
    if (booking && (await sessionMatches(env.AUTH_SECRET, request, booking.email, now.getTime()))) await keep(true)
  }
  return json(502, { ok: false, error: 'not_confirmed' })
}

export type PayStatus = { status: 'paid' | 'not_confirmed' | 'unpaid'; order_id: string; amount_minor: number; currency: Currency; payment_id?: string; paid_by?: string }

/** For the owner's list: what is on file for each booking. Empty while payment has never been on (no table). */
export async function payStatusByBooking(env: PayEnv): Promise<Map<string, PayStatus>> {
  const out = new Map<string, PayStatus>()
  let rows: (PayRow & { paid_by: string | null })[] = []
  try {
    rows = (await env.DB.prepare('SELECT * FROM call_payments').all<PayRow & { paid_by: string | null }>()).results ?? []
  } catch {
    return out
  }
  for (const r of rows) {
    out.set(r.booking_id, {
      status: r.paid_at ? 'paid' : r.payment_id ? 'not_confirmed' : 'unpaid',
      order_id: r.order_id,
      amount_minor: r.amount_minor,
      currency: r.currency,
      ...(r.payment_id ? { payment_id: r.payment_id } : {}),
      ...(r.paid_by ? { paid_by: r.paid_by } : {}),
    })
  }
  return out
}

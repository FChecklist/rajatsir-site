// Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
// Purpose: POST /api/owner/payment-check, OWNER ONLY (same key as the bookings list; anybody else gets 404).
//   {order_id}                              asks IT Services again about the payment the window reported.
//   {order_id, payment_id, seen_in_ledger: true}  records a payment the owner has seen in the IT Services ledger. Needed when the payer's
//                                           browser closed before reporting it. It moves no money and calls nobody.
import { isOwner } from '../_ledgerc.js'
import { confirmPayment, type PayEnv, type PayRow } from '../../_lib/discussion-pay'

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
const gone = () => json(404, { error: 'Not found.' })

export const onRequestPost: PagesFunction<PayEnv> = async (ctx) => {
  const env = ctx.env
  const request = ctx.request as unknown as Request
  if (!env.DB || !isOwner(request, env)) return gone()
  const b = (await request.json().catch(() => null)) as { order_id?: unknown; payment_id?: unknown; seen_in_ledger?: unknown } | null
  if (!b || typeof b.order_id !== 'string') return json(400, { ok: false, error: 'bad_request' })
  let row: PayRow | null = null
  try {
    row = await env.DB.prepare('SELECT * FROM call_payments WHERE order_id = ?1').bind(b.order_id).first<PayRow>()
  } catch {
    row = null
  }
  if (!row) return json(404, { ok: false, error: 'unknown_order' })
  if (row.paid_at) return json(200, { ok: true, status: 'paid' })
  const now = new Date()
  if (b.seen_in_ledger === true) {
    if (typeof b.payment_id !== 'string' || !/^pay_\w+$/.test(b.payment_id)) return json(400, { ok: false, error: 'bad_request' })
    await env.DB.prepare("UPDATE call_payments SET payment_id = ?1, paid_at = ?2, paid_by = 'owner' WHERE order_id = ?3 AND paid_at IS NULL")
      .bind(b.payment_id, now.toISOString(), row.order_id)
      .run()
    return json(200, { ok: true, status: 'paid' })
  }
  const state = await confirmPayment(env, row, now)
  return json(200, { ok: true, status: state === 'paid' ? 'paid' : state === 'failed' ? 'unpaid' : row.payment_id ? 'not_confirmed' : 'unpaid' })
}

export const onRequest: PagesFunction<PayEnv> = async () => gone()

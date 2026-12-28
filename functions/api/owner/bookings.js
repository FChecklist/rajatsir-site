// Project: RAJATSIR (rajatsir-site) | Version: 1.7.1 | Change ID: CHG-RAJATSIR-20261227-BOOKINGS | Date: 2026-12-27
// Purpose: GET /api/owner/bookings lets the owner read the coming 1st discussion bookings without opening the database console.
// OWNER ONLY (Authorization: Bearer <OWNER_LEDGER_KEY>, the same key as the ledger view). Anybody else, and any other method,
// gets the same 404 as an address that does not exist. Read only: nothing is changed or sent. The connection-address hash is never returned.
// CHG-RAJATSIR-20261228-DISCPAY: each booking also says paid, not_confirmed or unpaid (payment for the 1st discussion, switched off).
import { isOwner } from "../_ledgerc.js";
import { istToday } from "../../../src/shared/booking";
import { payStatusByBooking } from "../../_lib/discussion-pay";

const headers = { "content-type": "application/json", "cache-control": "no-store" };
const gone = () => new Response(JSON.stringify({ error: "Not found." }), { status: 404, headers });

export async function onRequestGet({ request, env }) {
  if (!env.DB || !isOwner(request, env)) return gone();
  // Only today (India time) and later: past bookings are not needed to make the calls.
  const from = istToday(new Date());
  const { results } = await env.DB.prepare(
    "SELECT id, slot_date, slot_time, name, mobile, email, purpose, created_at FROM call_bookings WHERE slot_date >= ?1 ORDER BY slot_date, slot_time LIMIT 500",
  ).bind(from).all();
  // The booking number is the same short form the booker sees on the screen.
  const pay = await payStatusByBooking(env);
  const bookings = (results ?? []).map(({ id, ...b }) => ({ ref: String(id).slice(0, 8).toUpperCase(), ...b, payment: pay.get(id) ?? { status: "unpaid" } }));
  return new Response(JSON.stringify({ ok: true, from, bookings }), { headers });
}
export const onRequest = () => gone();

// Starts a payment: validates the booking details and asks Razorpay (the account of IT Services by Rajat Agarwal) for an Order.
// The price is decided HERE, never by the browser. The browser opens Razorpay's window inside the registered website's pay frame (HOP_URL),
// then sends the signed result to /api/verify. The booking is written to this website's own ledger (C, see _ledgerc.js) the moment the buyer starts paying,
// with its txn_id (COA-<payment id>); the same txn_id travels in the Razorpay order notes (A) and the central ledger (B).
import { later, openPayment, attachOrder, voidPayment, pushSummaries, txnIdOf } from "./_ledgerc.js";
import { CONSENT_VERSION, consentOk, bundleHash, recordConsent } from "./_consent.js";
import { humanTime, overLimit } from "./_limit.js";
import { sessionMatches } from "../_lib/session.ts";
const PRICE_INR = 19999; // per startup, GST not charged (IT Services by Rajat Agarwal is not GST registered)
const MAX_STARTUPS = 5;
const HOP_URL = "https://itservices-rajat-agarwal.pages.dev/payframe/";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const rand = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");
const clean = (v, max) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
// Indian payers see UPI first (on a phone this opens their UPI app); cards, net banking and wallets stay one tap away.
const UPI_FIRST = { display: { blocks: { upi: { name: "Pay with UPI", instruments: [{ method: "upi" }] }, other: { name: "Cards, net banking, wallets", instruments: [{ method: "card" }, { method: "netbanking" }, { method: "wallet" }] } }, sequence: ["block.upi", "block.other"], preferences: { show_default_blocks: false } } };

// Central payments (2026-10-12): the order is opened through IT Services by Rajat Agarwal so it lands in the ONE Razorpay ledger as
// razorpay / IT Services / rajat-agarwal-startup-coach / sales / startups_N.
// v1.4.0 (RS-8, owner rule 26 Nov 2026: no product calls Razorpay itself): there is NO direct fallback any more. Without PAY_SERVICE_KEY, or if the central service cannot be
// reached, the buyer is told to try again shortly and the ledger row is voided; this website never opens a Razorpay order itself.
const SITE = "rajat-agarwal-startup-coach.pages.dev";
async function centralOrder(env, o) {
  if (!env.PAY_SERVICE_KEY) return null;
  try {
    const r = await fetch((env.PAY_SERVICE_URL || "https://itservices-rajat-agarwal.pages.dev").replace(/\/+$/, "") + "/api/pay/order", {
      method: "POST", headers: { "content-type": "application/json", "x-site-key": env.PAY_SERVICE_KEY }, signal: AbortSignal.timeout(6000),
      body: JSON.stringify({ site: SITE, product: "startup_coach", plan: o.plan, amount_minor: o.amount, currency: "INR", payment_ref: o.receipt, payer_email: o.email, payer_phone: o.phone, extra_notes: o.notes }),
    });
    const d = await r.json().catch(() => ({}));
    return r.ok && d.orderId ? { id: d.orderId } : null;
  } catch { return null; }
}

export async function onRequestPost(ctx) {
  const { request, env } = ctx;
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== url.origin) return json({ error: "Not allowed." }, 403);
  // Owner rule: payments are OFF until the owner says yes. The Razorpay and central-payment keys exist in production, so this switch is the only thing that keeps an order from being opened by hand.
  // PAYMENT_LIVE must be exactly "1" (never set in production). Otherwise nothing is checked, nothing is written and no order is opened.
  // CLOSED (owner decision, 10 Dec 2026): this legacy checkout is shut for good. No order can be opened from this site; payments go only through
  // IT Services by Rajat Agarwal. The code below is dead and kept only until it is removed in a later release.
  return json({ error: "Payment on this page is not open. Rajat Sir's office confirms your booking by e-mail.", off: true }, 410);
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.PAY_SERVICE_KEY) return json({ error: "Online payment is being switched on. Please call +91 96503 97480 to book your seat.", off: true }, 503);
  const raw = await request.text();
  if (raw.length > 4096) return json({ error: "Request too large." }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: "Bad request." }, 400); }
  if (!b || typeof b !== "object") return json({ error: "Bad request." }, 400);
  if (b.website) return json({ error: "Not allowed." }, 400); // honeypot: real people never fill this field
  if (!humanTime(b.t)) return json({ error: "Please take a moment to fill in the form, then try again.", code: "too-fast" }, 400); // bot check: the page reports how long it was open
  const cs = b.consent; // all three boxes must be ticked AND the request must carry the current version of the words
  if (!consentOk(cs)) return json({ error: "Please tick all three boxes to continue.", code: "consent-required", kind: "K7", version: CONSENT_VERSION }, 400);
  const name = clean(b.name, 80), startup = clean(b.startup, 100), email = clean(b.email, 120).toLowerCase();
  const digits = String(b.phone ?? "").replace(/\D/g, "").replace(/^(91|0)+(?=\d{10}$)/, "");
  const qty = Number(b.qty ?? 1);
  if (name.length < 2) return json({ error: "Please enter your name." }, 400);
  if (startup.length < 2) return json({ error: "Please enter your startup's name." }, 400);
  if (!EMAIL.test(email)) return json({ error: "Please enter a valid e-mail address." }, 400);
  if (!/^[6-9]\d{9}$/.test(digits)) return json({ error: "Please enter a valid 10-digit Indian mobile number." }, 400);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_STARTUPS) return json({ error: `You can book 1 to ${MAX_STARTUPS} startups at a time.` }, 400);
  // The e-mail address must have been verified in this browser (6-digit code or sign-in link): the receipt and the private access link go there.
  if (!(await sessionMatches(env.AUTH_SECRET, request, email))) return json({ error: "Please verify your e-mail address first.", code: "email-not-verified" }, 401);
  const lim = await overLimit(env, request, email, Date.now());
  if (lim.over) return json({ error: "Too many booking attempts just now. Please wait a little while, or call +91 96503 97480 to book.", code: "slow-down" }, 429);
  const total = PRICE_INR * qty;
  const payId = "sc_" + rand(8), receipt = payId, txn = txnIdOf(payId), now = Date.now(), plan = `startups_${qty}`;
  // Razorpay allows 15 notes in all. Through the central service it adds site, stream, product, plan, variation, payment_ref and txn_id (7) and keeps only the first
  // 9 of ours, so the buyer's details come first; the title and the unit price are the two it can lose.
  const buyer = { consent: `K7|${CONSENT_VERSION}|ABC|${await bundleHash()}|${new Date().toISOString()}`, startup, startups: String(qty), name, email, mobile: "+91" + digits, brand: "Rajat Agarwal, Startup Coach" };
  const extra = { ...buyer, title: "Startup coaching programme (12 steps)", per_startup_inr: String(PRICE_INR) };
  const db = env.DB; let ledger = false;
  if (db) { try { await openPayment(db, { id: payId, amountMinor: total * 100, startups: qty, org: startup, name, email, phone: "+91" + digits }, now); ledger = true; } catch { /* the buyer is never stopped by the ledger */ }
    if (ledger) { try { await recordConsent(db, payId, now); } catch { /* the proof is also in the Razorpay order notes */ } } }
  const order = await centralOrder(env, { plan, amount: total * 100, receipt, email, phone: "+91" + digits, notes: extra });
  if (!order) { if (ledger) await voidPayment(db, payId, Date.now()).catch(() => {}); return json({ error: "The payment service is not reachable right now. Please try again shortly.", code: "central-down" }, 503); }
  if (ledger) { try { await attachOrder(db, payId, order.id, Date.now()); } catch { /* verify still finds the buyer's details in the order notes */ } }
  if (db) await later(ctx, () => pushSummaries(env, Date.now())); // a change that waited inside the 30-minute window goes now
  return json({
    hop: env.HOP_URL || HOP_URL,
    razorpay: {
      keyId: env.RAZORPAY_KEY_ID, orderId: order.id, amount: total * 100, currency: "INR",
      name: "Rajat Agarwal, Startup Coach", description: "Startup coaching programme | IT Services by Rajat Agarwal",
      prefill: { name, email, contact: "+91" + digits }, notes: { startup, startups: String(qty) }, theme: { color: "#F5820A" }, config: UPI_FIRST,
    },
    total, txnId: txn,
  });
}
export const onRequest = () => json({ error: "Not found." }, 404);

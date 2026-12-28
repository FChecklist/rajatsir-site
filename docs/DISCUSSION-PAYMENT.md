# Payment for the 1st discussion (30 minutes): built, switched off

Project RAJATSIR, change CHG-RAJATSIR-20261228-DISCPAY, 28 Dec 2026. Owner answers of 28 Dec: India Rs 1,972; outside India US$25; payee IT Services by Rajat Agarwal through Razorpay.

## What it does
Booking works as before and needs no payment. After a booking, and only when switched on, the page offers to pay. India or outside India starts from the country Cloudflare reports and the payer's own choice wins (the rule the games use). The amount is fixed in the server code (`src/shared/discussion-price.ts`). The order is opened by IT Services (`/api/pay/order`), the payment window runs in the IT Services pay frame, and the booking is marked paid (table `call_payments`) only after IT Services confirms (`/api/pay/verify`). This website holds no Razorpay key.

IT Services needs no code change: its live branch already accepts INR and USD orders and already lets startup.rajatsir.com open the pay frame.

## Two locks, both off
1. `TERMS_ALLOW_PAYMENT = false` in `src/shared/discussion-price.ts`.
2. Pages secret `DISCUSSION_PAY_LIVE` not set (only the exact value `1` counts).

## Switch-on (only after the owner's separate yes)
1. The owner approves the Terms wording below (and the Privacy line).
2. One change: publish that wording in `src/content/legal.ts`, set `TERMS_ALLOW_PAYMENT = true`, update the tests that pin the old wording and the lock. Audit, merge.
3. IT Services live database: confirm the `site` row `rajat-agarwal-startup-coach.pages.dev` is active and has a key hash (its `webhook_url` stays empty).
4. Cloudflare Pages project `rajat-agarwal-startup-coach`: set the secrets `PAY_SERVICE_KEY` (this website's IT Services key) and `DISCUSSION_PAY_LIVE` = `1`.
5. Apply `migrations/0007_call_payments.sql` to the site's database (the code also creates the table on first use).
6. Deploy. Then the owner makes one real payment and one refund and checks both in the IT Services ledger (txn id `COA-DISC-<booking number>`).

To switch off: delete `DISCUSSION_PAY_LIVE` and redeploy.

## Unconfirmed payments
- A booking has one order, and its currency is fixed by that order. To change India or outside India afterwards, the payer writes to Rajat Sir (there is no self-service change).
- A report is checked with IT Services before it is kept. A rejected one is not kept. If IT Services cannot be asked, only the signed-in booker's report is kept, and it is cleared if IT Services later rejects it.
- Once a report is kept, no new payment is offered until IT Services confirms it or says it failed.
- `GET /api/owner/bookings` shows `payment.status`: `paid`, `not_confirmed` or `unpaid`.
- `POST /api/owner/payment-check` with `{"order_id": "..."}` checks a `not_confirmed` payment again.
- If the payer's browser closed before reporting, the booking shows `unpaid` although IT Services has the money. Look for `COA-DISC-<booking number>` in the IT Services ledger, then send `{"order_id": "...", "payment_id": "pay_...", "seen_in_ledger": true}`. Check the ledger this way before asking anyone to pay again.
- The booking e-mail does not show paid or unpaid.

## Proposed Terms change (NOT published; for the owner)
Replace clause 4.4 "No payment is taken on this website." with:

> 4.4 The first 30-minute discussion can be paid for on this website after it is booked: Rs 1,972 from India, US$25 from outside India. The payment is taken by IT Services by Rajat Agarwal through Razorpay. The booking is received whether or not the payment has been made. Refunds follow the refund terms of IT Services by Rajat Agarwal.

Every other clause of the Terms and the Privacy Notice that speaks of payment must be read again in the same change. Proposed Privacy line:

> When you pay for the first discussion, your name, e-mail and mobile number are passed to IT Services by Rajat Agarwal and Razorpay to take the payment; this website keeps the order and payment numbers, the amount and the date.

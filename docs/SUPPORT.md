# Support steps: Rajat Sir Startup Coach (P09)

**Status:** DRAFT for owner review (12 Dec 2026). Owner confirms: reply times, who answers, and the sentences a visitor reads.
**Contacts:** use the values in `src/content/site.ts` (`CONTACT`). Do not copy addresses into other files.

## For the first customer (steps)

1. **Cannot get a sign-in code.** Ask the visitor to check spam, then wait 2 minutes and ask for a new code. Codes expire after 15 minutes. After 5 wrong codes the same address is locked for 15 minutes. Limits: 3 code requests per address per hour; 10 per address per day.
2. **Calendar says it could not be loaded.** Ask the visitor to refresh once. If it still fails, check `https://startupcoach.rajatsir.com/api/booking` (should return JSON). If that fails, follow the deploy rollback in `docs/DEPLOY-RUNBOOK.md`.
3. **Booking says the slot is taken.** Ask the visitor to pick another slot. Answer code 409 means someone booked that slot first.
4. **Booking says too many requests.** Limit: 3 bookings per internet address per hour, and 100 per day for the whole site. Ask the visitor to wait an hour.
5. **Visitor wants to pay.** No payment is taken on this site. Payment (where it applies) goes through IT Services by Rajat Agarwal. Say so and point to the contact.
6. **Visitor wants their data deleted.** The owner runs the erase steps (owner item B-11, not yet tested) and confirms in writing. The owner decides the reply time.
7. **No confirmation e-mail arrived for a booking.** Booking confirmation mail is OFF by default (`BOOKING_MAIL_LIVE`). The owner reads bookings directly. Say so honestly; do not promise a mail.
8. **A bug on a page.** Ask for the page address and the phone or browser used. Log it in the open issues list (ops-register `projects/P09/NEXT_ACTIONS.md`).

## What the support person must never do

- Ask for a password, a payment card or a one-time code of another person.
- Read or forward another person's booking to anyone except the owner.
- Promise a refund, a credit, a mail or a reply time that the owner has not confirmed.

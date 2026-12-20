# Privacy (DPDP-aligned)

The visitor-facing text is on the site at `/privacy` (source: `legal/privacy.frag.html`, reviewed text carried over from the Startup Coach site and extended for sign-in and the college forms).

| Topic | Rule |
|---|---|
| Booking data (1st discussion) | Name, verified e-mail, mobile, the day picked and the time slot (11:00 to 11:30 AM IST), the project line if given, the booking number, the server receipt time of the 18-or-older confirmation (bookings from 1.4.6 on), a normalised e-mail address and a connection-address hash (both used to count requests per address to limit misuse). The form has one tick box (I confirm I am 18 or older) and no agree box; no payment on this form. Kept 365 days after the day of the discussion, then deleted by the owner's retention job (the job is run by the owner; it is not scheduled yet). |
| Sign-in data | The e-mail address; HMAC of the 6-digit code and link token (never the digits); 15-minute life; a log line per issue/attempt/success keyed by a one-way e-mail code, no digits. Retention (owner job, 10 Dec 2026): codes and links deleted after 30 days; sign-in log after 90 days; rate counters after 2 days. |
| College enquiry / appointment | Name, verified e-mail, phone, institute, role, optional date/time/message, consent time, salted IP hash. **Deleted 18 months after it was sent, by the owner's retention job (not yet scheduled).** |
| IP address | The raw address is never stored; a salted, daily-rotating hash of it is stored with bookings, enquiries and counters. Daily-rotating salted HMAC (rate limits). |
| Consent | Unticked boxes; checked in the browser and on the server (422 without it). |
| Cookies | One essential signed sign-in cookie (rs_session), set only after the visitor verifies an e-mail, up to 400 days, renewed when used (at most once a day), removed by "Use another e-mail" or sign-out. A 15-minute confirm-button cookie (rs_link_nonce, path /api/auth/link) is set when the sign-in page is opened. No advertising or analytics cookies. Cloudflare Turnstile may set technical cookies, which the site does not read. Razorpay cookies are not set by this site (the payment form is closed). |
| Access / correction / export / delete | On request to the owner (contact address to be approved by the owner); operator steps in `docs/DEPLOY-RUNBOOK.md`. |
| Processors | Cloudflare (hosting, D1, Turnstile), Cloudflare Email Sending (booking e-mails; off until the owner switches it on) and Resend (sign-in codes and enquiry mail), and Razorpay (payment provider, for payments made before payments were closed on 10 and 12 December 2026; no data is sent to it today), Google (the owner's mailbox). |
| Tracking | None. Google Analytics from the old site is not loaded. |

## Owner decision pending (B-31): payer records from before 10 Dec 2026

NOT PUBLISHED and not in any served page. It needs the owner's approval under B-31 (ops-register). The owner's count query on the production payment table has not been run by this build. Proposed sentence, to be shown after the processors list in the privacy notice only if the owner approves it:

> "If you paid for a discussion through an earlier version of this site (before 10 December 2026), the payment record (your name, e-mail address, mobile number, amount, status and date) is kept by Rajat Agarwal as billing records for accounts and tax, for as long as the law requires, and is not used for anything else."

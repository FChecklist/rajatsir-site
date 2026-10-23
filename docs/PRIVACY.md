# Privacy (DPDP-aligned)

The visitor-facing text is on the site at `/privacy` (source: `legal/privacy.frag.html`, reviewed text carried over from the Startup Coach site and extended for sign-in and the college forms).

| Topic | Rule |
|---|---|
| Booking data | Name, e-mail, mobile, startup, seats; consent proof (3 boxes with version, time, text hash); Razorpay payment facts. Retention as in the Privacy Notice (unpaid bookings 30 days; billing kept for audit/tax). Unchanged Coach behaviour. |
| Sign-in data | The e-mail address; HMAC of the 6-digit code and link token (never the digits); 15-minute life; a log line per issue/attempt/success keyed by a one-way e-mail code, no digits. |
| College enquiry / appointment | Name, verified e-mail, phone, institute, role, optional date/time/message, consent time, salted IP hash. **Deleted automatically after 18 months.** |
| IP address | Never stored. Daily-rotating salted HMAC (rate limits). |
| Consent | Unticked boxes; checked in the browser and on the server (422 without it). |
| Cookies | One essential signed sign-in cookie, set only after the visitor verifies an e-mail, up to 400 days, renewed on use, removed by "Use another e-mail". No advertising or analytics cookies. Razorpay and Turnstile may set technical cookies. |
| Access / correction / export / delete | On request to rajatsiroffice@gmail.com; operator steps in `docs/DEPLOY-RUNBOOK.md`. |
| Processors | Cloudflare (hosting, D1, Turnstile), Razorpay (payment), Resend (e-mail), Google (the owner's mailbox). |
| Tracking | None. Google Analytics from the old site is not loaded. |

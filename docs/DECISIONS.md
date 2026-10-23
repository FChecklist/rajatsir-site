# Decisions

Every judgement call, including what was left out and why. "Owner?" marks something only the owner can settle.

## The one-page merge (owner brief, 24 Oct 2026)
| ID | Decision | Why | Owner? |
|---|---|---|---|
| M-01 | **One single page** holds rajatsir.com and the Rajat Agarwal Startup Coach site: founders (coaching + booking + payment), colleges (Student Success Workshop + enquiry/appointment), about, FAQ. Legal pages (`/terms`, `/privacy`, `/pricing`, `/legal-position`) stay separate because the payment consent and the e-mails link to them. | Owner: "merged into one single page, keep it simple". | No |
| M-02 | **Site on rajatsir.com, Proof Forge on app.rajatsir.com.** Proof Forge (the 12-step app buyers get after paying) stays its own free Cloudflare project; this site links to it through the access link in the confirmation e-mail. | Owner chose it. Nothing in the working payment or Proof Forge code is rewritten; Proof Forge's signed-release checks and separate database stay intact. | Needs the `app.` DNS record at cutover |
| M-03 | The merged site is built **in this repo** and deployed into the existing **`rajat-agarwal-startup-coach` Pages project**, so the live D1 ledger, secrets, Razorpay path and ledgers A/B/C carry over. The coach's payment functions (`checkout`, `verify`, `webhook`, ledger, consent, limits, retention) and their 94 tests were copied unchanged except for the two changes below. | Safest way to keep a live, tested money path. | No |
| M-04 | Two edits to the copied payment code: (1) `checkout` now requires a verified e-mail (cookie) matching the booking e-mail; (2) "call or WhatsApp" became "call". | Owner items 11 and 12. | No |
| M-05 | **E-mail sign-in** (owner item 12): one e-mail carries a 6-digit code AND a sign-in link; either signs in. Used before booking, enquiry and appointment. The verified e-mail is remembered in that browser for 400 days (the longest browsers allow), renewed on every visit, removed with "Use another e-mail". | Option 1 and option 2 together in one message is the simplest for the visitor. | No |
| M-06 | **No WhatsApp anywhere** (no wa.me link, no floating button, no business-WhatsApp number on the page). Contact is e-mail and the phone number already shown on the Coach and IT Services sites. | Owner item 11. | No |
| M-07 | **No SMS.** | Owner item 10. | No |
| M-08 | **Payment only through IT Services by Rajat Agarwal (Razorpay)**, via the existing booking flow. The old public payment block (UPI ID, PayTM number, PayPal link, full HDFC SWIFT/account details, the Rs 15,000 + GST price) is **removed from the site**. | Owner item 14. It also removes a public bank account number (a fraud risk). | **Yes**: confirm the "What Investors Want" Rs 15,000 offer is retired. |
| M-09 | "What Investors Want / 30+30+30" pages (`/services`, `/what-investors-want`, `/Achieve_Rs_1_Crore_First.php`, `/service-details`, `/contact`) **301 to the matching section** of the one page; the six-topic mentoring text is not republished. | The 12-step programme is the current offer. | **Yes** if you want those six topics back as a section. |
| M-10 | Gen-B team (Suman P., Subhadip C., Suvajit G.) and Dr Pallavi Agarwal are **not on the page**. | One coach brand, simpler page; the unrelated template leftovers had no photos paired with real roles on the live brochure. | **Yes**: say if they should appear. |
| M-11 | Tracking: Google Analytics `G-1NDBWBFKWP` is **not loaded** and no cookie banner is needed. | DPDP-aligned and fast. Cloudflare Web Analytics (free, cookie-less) can be added in one line. | Optional |
| M-12 | Palette and footer follow the Coach site (saffron, teal, sky blue, cream; footer block shared with IT Services and the games sites incl. the registered business address and policy links Razorpay requires). Fonts stay Rajdhani + Rubik from the original rajatsir.com, self-hosted. | Consistency across the owner's sites. | No |
| M-13 | **Audit, test, gap fix** (owner item 15): see `docs/CHECKLIST.md` and `docs/SECURITY.md`. Go-to-market steps are listed in the runbook as owner actions (no spend, no outreach done by this session). | | |
| M-14 | `not re-deploying` the live IT Services site now: adding `rajatsir.com` to its payment-frame allow-list (`payframe/pay.js` `ALLOWED`, `_headers` `frame-ancestors`) is a step of the DNS cutover, not before. The site works on its `pages.dev` address with today's allow-list. | Keeps the working payment frame untouched until needed. | Done at cutover |

## Carried over from the first rajatsir.com build
| ID | Decision | Why |
|---|---|---|
| D-01 | `blog`, `testimonials`, `service-details` were **placeholder template text** (lorem ipsum, invented names, 2020 dates): redirected, not rebuilt. | Publishing them would harm credibility. |
| D-02 | Two WhatsApp numbers on the old site (852 773 6611 and 852 778 4666) are moot now: WhatsApp is not used. | Owner item 11. |
| D-03 | `info@rajatsir.com` (found only in an HTML comment) is **not used**; mail goes to `rajatsiroffice@gmail.com` (the address on the Coach and IT Services sites). | Real, public, owner-confirmed address. |
| D-04 | Appointment form and thank-you page are **new** (the original had neither; the PM brief asked for them). One endpoint serves both forms. | Brief. |
| D-05 | The original floating "Enquiry Now" form posted nowhere. It is replaced by the real enquiry form in the colleges section. | Do not reproduce a form that discards messages. |
| D-06 | Cloudflare **Turnstile** guards "E-mail me the code" (the only action that sends mail to a stranger); honeypot and rate limits guard every form; reCAPTCHA and the image captcha are gone. | PM rule; the code request is the abuse target, so the bot check sits there. |
| D-07 | **No separate 6-digit passcode for the brochure beyond e-mail sign-in**: the PM passcode rules (HMAC-only storage, 15-minute expiry, single use, 5 tries then lock, constant-time compare, audit log without digits) are implemented in `functions/_lib/passcode.ts` + `auth.ts` and covered by 20 tests. | Standards section 3. |
| D-08 | Retention: enquiries 18 months, deleted automatically; sign-in codes 15 minutes; billing records as per the Coach Privacy Notice. | DPDP. |
| D-09 | **No client-side router.** Pre-rendered HTML for every page; **JavaScript is loaded only when needed** (1.3 KB at first load; the React chunk loads when a form nears the screen or on first touch). Plain-DOM mobile menu. | Lighthouse budget with a big page; simplest thing that meets it. |
| D-10 | `font-display: swap` with metric-matched Arial fallbacks (numbers from `@capsizecss/metrics`); hero box reserves its size; below-the-fold sections use `content-visibility: auto`. | Measured: removed a 0.17 layout shift and cut first paint. |
| D-11 | Primary button is saffron with dark text; teal `#0b6b5e` for text-on-colour; all pairs pass WCAG AA (axe clean). | Accessibility. |
| D-12 | Footer keeps the Coach/IT Services "Test a payment (Rs 1)" link as on the Coach site today. | Parity with the live site. |

# Changelog

Newest first. Dates are commit dates. What a visitor or the owner would notice, in plain words. Commit ids are from `git log`.


## v1.4.0 - minor release, built 2026-12-02 (status: built, awaiting audit and deploy; not deployed)
**What.** BOSS rulings of 2 Dec 2026 applied to the site (ops-register `pending.csv` RS-1 to RS-10, compare note `state/COMPARE-RAJATSIR-2026-12-02.md` section 9).
**RS-1 price.** /pricing, /terms, /legal-position, /llms.txt and the page titles say one thing: the 1st 30-minute discussion is written `₹1,972` (rupee sign), then "as per project". The old 12-step programme price, "only 10 seats a month", the 1 to 5 startup price table and the refund-back targets are removed.
**RS-2 payment.** No payment code added. The pages say no payment is taken on the booking form and that Rajat Sir's office confirms the booking by e-mail. Not done: a pay link (the IT Services pay frame must list `https://startup.rajatsir.com` first: FChecklist/itservices-site PR #5, not merged, not deployed).
**RS-3 e-mail.** A booking can send a confirmation to the booker and an alert to the owner, through the existing `sendMail`. OFF by default: only the secret `BOOKING_MAIL_LIVE` set to exactly `1` turns it on. A mail problem never fails a booking. The page shows "A confirmation is on its way" only when one was really sent.
**RS-4 tick boxes.** The tick-box text is deleted from Terms (clause 13), Privacy (the "three boxes" row) and Legal Position (statement 7).
**RS-5 retention.** Privacy has a row for 1st-discussion booking data: kept 365 days after the day of the call, then deleted (owner may change the number). The deletion is added to the existing owner-only retention job, which only counts until the owner switches it on; nothing schedules it.
**RS-6 refund.** The refund promise is replaced by "an amount paid and not used stays with your order as credit for 365 days" (Terms clause 8, Pricing, Legal Position, llms.txt).
**RS-7 wording.** Home: rupee sign instead of "Rs", no we/our/us (also in the booking form messages, /thank-you, /privacy, /terms), "Who the programme is for", body copy spells "focused" (the owner's own heading "Focussed work on Start-up Success" stays exactly as he wrote it, also in the meta description, structured data and llms.txt: BOSS ruling), WhatsApp prefilled line now "Hi, I am interested in the 1st discussion with Rajat Sir".
**RS-8 payments.** `functions/api/checkout.js` no longer opens a Razorpay order itself; with no central service the buyer is told to try again shortly. Manifest description no longer names the old 12-step programme.
**RS-10 footer.** Footer links and small buttons are 44 px tall; the footer shows "Version 1.4.0, released 2 Dec 2026" (read from `/version.json`); the full street address is only in Terms clause 12 (Grievance Officer), every other page keeps "Ghaziabad, India".
**Not done (owner or later):** RS-9 chat; "139" mark (not on any live site; Moneypenny PR open); language dropdown; grievance mailbox `grievance@rajatsir.com`; Bangladesh US$ price; a schedule for the retention job; "You must be 18" line in Privacy and llms.txt; the old dormant checkout, Proof Forge and access-link rows still named in /privacy; the dormant Home.tsx and checkout price constants.
**Tests.** New `tests/v140.test.ts` (24), booking mail tests (6) in `tests/booking.test.ts`, retention test, checkout tests (3); `tests/llms.test.ts`, `tests/dist.test.ts`, `test/*.test.js` updated to the new text and to the central-only order.
**Where.** `legal/*.frag.html`, `public/llms.txt`, `src/routes.tsx`, `src/pages/HomeSimple.tsx`, `src/pages/Misc.tsx`, `src/components/CallBooking.tsx`, `src/components/Layout.tsx`, `src/styles.css`, `src/content/site.ts`, `src/entry-server.tsx`, `vite.config.ts`, `functions/_lib/booking.ts`, `functions/_lib/env.ts`, `functions/api/checkout.js`, `functions/api/_retention.js`, `package.json`, `public/version.json`, docs, tests.

## v1.3.1 - patch release, release date 2026-12-01 (status: released)
**What.** The 1st discussion booking form now accepts Bangladesh mobile numbers (+880, 880 or 01 forms) as well as Indian ones, in the browser and on the server. Indian rules are unchanged. A Bangladesh number is stored with +880 in front; an Indian one as before (10 digits). The page, the quick answer and /llms.txt say so and ask visitors from other countries to write on WhatsApp or by e-mail.
**Not changed.** Booking rules, database schema, rate limits (they count by IP address and per day, not by phone number), price, and the hidden payment form and `/api/checkout`, which still take Indian numbers only. No e-mail or WhatsApp message is sent for this booking.
**Where.** `src/shared/booking.ts`, `src/pages/HomeSimple.tsx`, `public/llms.txt`, `package.json`, `public/version.json`, `tests/`, docs.

## v1.3.0 - minor release, release date 2026-12-01 (status: released)
**What.** Owner order 1 Dec 2026: "startup.rajatsir.com - focused on Bengal, Orissa, Assam, Bangladesh markets". The page says, in plain words, that the programme is for startup founders and college students of West Bengal, Odisha (Orissa), Assam and Bangladesh: a line under the first heading, a short section "Where we focus", the page description, `/llms.txt`, and structured data (`areaServed` on a new Service entry).
**Time.** The page said "India time"; it now says "India time (IST)" and adds a quick answer: Bangladesh time is 30 minutes ahead of India time, so 11:00 AM IST is 11:30 AM in Bangladesh.
**Bangladesh booking.** The booking form accepts Indian mobile numbers only (unchanged), so the page, the quick answer and `/llms.txt` now say so and ask visitors from Bangladesh to write on WhatsApp or by e-mail (audit finding).
**Not claimed.** No office, visits, local partners, past students or local-language support. No Bengali, Odia or Assamese text. Nothing is said about how someone in Bangladesh pays (open question for the owner).
**Unchanged.** 1st discussion, Rs 1972, "Fees: as per project.", the photograph, booking rules, payment code, database, sign-in, headers, terms, privacy and refund texts.
**Build guard.** A production build now stops with a clear message when `VITE_TURNSTILE_SITEKEY` is empty or is a Cloudflare test key (`scripts/sitekey-guard.mjs`, called from `vite.config.ts`). Local builds and the tests set `ALLOW_TEST_SITEKEY=1` (`bun run build:local`, and `scripts/ensure-dist.ts`). Note: plain `bun run build` without the key now fails.
**Where.** `src/content/site.ts` (`MARKETS`), `src/pages/HomeSimple.tsx`, `src/routes.tsx`, `src/entry-server.tsx`, `src/components/CallBooking.tsx`, `public/llms.txt`, `vite.config.ts`, `scripts/sitekey-guard.mjs`, `scripts/ensure-dist.ts`, `package.json`, `public/version.json`, tests, docs.
**Tests.** `tests/dist.test.ts` (markets wording, "Odisha (Orissa)" once in the visible page, areaServed, IST and Bangladesh line, no Bengali/Odia/Assamese script, no office/partner claims), `tests/llms.test.ts`, `tests/sitekey-guard.test.ts`.

## v1.2.0 - minor release, release date 2026-12-01 (live, deployment 4c2d03b4)
**What.** The home page is redesigned for a founder or a student on a phone, on the owner's order of 1 Dec 2026. First screen: who Rajat Sir is, "Your 1st discussion" (Review your project, deck, and where you are stuck), "1st 30 minutes call - Rs 1972", "Fees: as per project.", the button "Book your 1st discussion", and "No payment is taken on this page." Then: torch line, programme (now "Focussed work on Start-up Success") with the two choices, "If you are a founder" and "If you are a student", what happens in the 30 minutes, fees, booking steps, calendar, quick answers, contact. The call is no longer called free; both "wait list is 4 weeks" lines are gone.
**Where.** `src/pages/HomeSimple.tsx`, `src/components/CallBooking.tsx` (button, confirmation, form note, purpose label), `src/components/Layout.tsx` (header button), `src/routes.tsx` (meta description), `src/styles.css`, `public/llms.txt`, `public/version.json`, `package.json`, tests, docs. No payment code, booking rules, database, anti-abuse or retention changed. The server sends no e-mail for this booking, so there is no e-mail text to correct. Terms and privacy do not speak of this call (the privacy notice also does not list the call booking data: owner to decide).
**Photo.** The owner's photograph is shown as supplied: the rounded top corners and the name card laid over it were removed; the name now sits under the photo.
**Tests.** `tests/dist.test.ts` order test updated to the new wording (same strictness) plus a new owner-order test (no "free", no wait list, no old programme name, Rs 1972, photo 960x1148 with no filter/rounding/overlay CSS); `tests/llms.test.ts` checks Rs 1972 against the home page and bans "free"/"wait list".
**Time slots.** A slot that cannot be chosen now says "For Existing Clients" instead of "Booked" (owner, 1 Dec 2026); this includes an 11:00 slot someone has already taken.
**Known, not changed.** The build needs `VITE_TURNSTILE_SITEKEY` set at deploy.

## Unreleased
**What.** Test-only: `test/ledgerc.test.js` "at most every 30 minutes" now pins the clock (`setSystemTime`, 2026-11-15) and resets it in `afterEach`. Before, it failed when run in the last 30 minutes of an Indian month, because the 30-minute wait crossed the month end. No product code, no version change.


## v1.1.3 - patch release, release date 2026-12-01
**What.** The site now names one address, `https://startup.rajatsir.com`, in its canonical tags, `og:url` and `og:image`, JSON-LD, `sitemap.xml`, `robots.txt` and `/llms.txt`. Before, all of these named `https://www.rajatsir.com`. No page wording, e-mail address, server check or Turnstile setting changed.
**Why.** Checked 1 Dec 2026: `https://startup.rajatsir.com/` answers 200, while `https://www.rajatsir.com/` and `https://rajatsir.com/` answer 301 to it. Search engines were told the canonical page is an address that redirects away, a conflicting signal.
**Where.** `src/content/site.ts` (`SITE.origin`), `scripts/prerender.mjs` (`ORIGIN`, for sitemap and robots), `public/llms.txt` (five links), `tests/dist.test.ts`, `public/version.json`, `package.json`, `docs/KNOWLEDGE.md`, `docs/DEPLOY-RUNBOOK.md`. The whole repo was searched for other hardcoded origins; the remaining hits are history in docs, the Turnstile and pay-frame notes in the runbook, and e-mail addresses, all left as they are.
**How.** One constant changed in each of the two places that hold it (the prerender script is plain Node and cannot import the TypeScript constant). The build writes the new origin everywhere else.
**Input.** None; build time only. **Output.** Every built page has `<link rel="canonical">` and `og:url` at `https://startup.rajatsir.com/...`; `sitemap.xml` lists five such addresses; `robots.txt` ends with `Sitemap: https://startup.rajatsir.com/sitemap.xml`.
**Tests.** `tests/dist.test.ts` has a new group "single site origin" (4 tests, literal origin): the `SITE.origin` value; canonical, og:url and og:image on every route (noindex pages have no canonical); sitemap locs and robots; and no built html, txt, xml, json or webmanifest file names `https://www.rajatsir.com` or `https://rajatsir.com` as an address. The two old sitemap and robots assertions were updated. `tests/llms.test.ts` already ties llms.txt links to the canonical tags. Mutation check: origin put back to www in site.ts, prerender.mjs and llms.txt, rebuilt, 5 tests failed; restored, rebuilt, all green.

## v1.1.2 - patch release, release date 2026-12-01
**What.** `/version.json` now says the truth: status live, a release date, and the booking window as the code has it (31 dates, from 31 to 61 days after today; it said "next 32 days"). No page, function or style change.

## v1.1.1 - released 2026-11-30 (PR #2; deployment 57f28318, rollback c5f57a30; never roll back to 237a3afa, which lacks the server functions)
**What.** `/llms.txt` now exists: a short markdown summary for AI assistants. It answered 404 before.
**Why.** So assistants that look for `/llms.txt` find the same facts the pages already show.
**Where.** `public/llms.txt`, `public/_headers` (a `/llms.txt` block: `text/plain; charset=utf-8`, one hour cache; the global security headers are untouched), `tests/llms.test.ts`, `public/version.json`, `package.json`, `docs/KNOWLEDGE.md`.
**How.** The file is copied into `dist` by the build like the other `public` files. It is plain text, so it is not in the service worker precache (`navigateFallback` is `null`), and `_redirects` has no catch-all, so nothing turns it into the app page.
**Logic.** Only what the built pages say: the offer, who it is for, the free 30-minute call and 4-week wait list, the booking window (first day today+31, 31 days, India time, 11:00 to 11:30 AM), the prices from the pricing page, the privacy summary, and the five public pages at the canonical address the pages use (`https://www.rajatsir.com`, from the canonical tags and sitemap). No contact details, no private routes, no outcome promises.
**Input.** `GET /llms.txt`. **Output.** The text file, `Content-Type: text/plain; charset=utf-8`.
**Tests.** `tests/llms.test.ts` (6 tests): file in dist, links are canonical and resolve to real pre-rendered, sitemap-listed pages, prices equal the source content and the built pricing page, no contact or private routes, header rule present and global headers kept, no redirect or service-worker fallback can catch it.
## v1.1.0 - 29 Nov 2026 (branch `rebuild/one-page-2026-11-28`, PR #1, deployed 29 Nov 2026 as c5f57a30)
Released (to be): not before an audit PASS by a different session. Version 1.0.0 stays live until then.

**What.** startup.rajatsir.com becomes a super simple one-page site: the owner's own story (spelling and grammar polished only), then a free 30-minute call booking with a 31-day calendar that starts at today+31 in India (the wait list is 4 weeks) and ends at today+61. Navigation is only Home, Programme, Book. `/version.json` added.
**Why.** Owner order of 28 Nov 2026 after reviewing the live hero ("Startup success, taught practically"): a simple rebuild that is easy to understand.
**Where.** `src/pages/HomeSimple.tsx` (page), `src/components/CallBooking.tsx` (calendar and form, hydrated on demand like the other forms), `src/shared/booking.ts` (all rules, shared by browser, Function and tests), `functions/_lib/booking.ts` and `functions/api/booking.ts` (server), `migrations/0006_call_bookings.sql` (table), `public/version.json`, `docs/KNOWLEDGE.md`.
**How.** The visitor sees the owner's story, taps "Book your 30-minute call", picks a day (buttons), sees four slots (11:00 to 11:30 AM Available; 11:30 AM to 12:00 noon, 2:00 to 2:30 PM, 2:30 to 3:00 PM Booked and not selectable), types name, mobile, e-mail and an optional one-line purpose, and presses the button. A confirmation with date, time and booking number replaces the form. No agree box. No payment (the call is free). No e-mail and no SMS is sent.
**Logic.** Dates are India time (Asia/Kolkata, UTC+05:30, no daylight saving). **Owner correction of 28 Nov 2026:** the first bookable date is today+31 (nothing earlier is shown as selectable or accepted), and the window is 31 dates, today+31 through today+61, rolling forward by one at every Indian midnight (18:30 UTC). Only the 11:00 slot can ever be booked. The server checks everything again (date in window (today+31 to today+61), only 11:00, mobile 10 digits starting 6 to 9, e-mail format, name), limits each IP to 3 bookings an hour and the whole site to 100 a day, drops bot submissions (hidden honeypot box), stores only a salted daily-rotating hash of the IP, and inserts the row with a UNIQUE key on (slot_date, slot_time), so two people pressing together can never both win: the loser gets "that day was just taken".
**Input.** `POST /api/booking` JSON: date (YYYY-MM-DD), slot ("11:00"), name, mobile, email, purpose (optional). `GET /api/booking` for availability.
**Output.** `{ok:true, ref, date, slot}` or 409 `slot_taken`, 422 `validation` with the field names, 429 `rate_limited`. Availability returns 31 days x 4 slots and no personal data.
**Hidden, not deleted.** The earlier long home page (`src/pages/Home.tsx`, Founders, Colleges, Enquiry and payment components, `/pricing`, legal pages, e-mail sign-in, payment Functions) is all still in the repo. The old home is switched off by `LEGACY_HOME = false` in `src/content/site.ts`; set it to `true` to bring it and the old navigation back. Old links such as `/#founders` still land on the one page. `/pricing` and the legal pages stay reachable from the footer.
**Tests.** `tests/booking.test.ts` (19 tests: window today+31 to today+61, edges today+30 rejected / today+31 accepted / last day accepted / day after last rejected, in the browser rules and in the server, India midnight rollover at 18:29:59 / 18:30:00 UTC, year end, only 11:00 selectable, double-booking and simultaneous booking, validation, rate limit, honeypot, no raw IP stored, no e-mail queued). Seen-to-fail: `node scripts/mutation-check-booking.mjs` breaks 17 rules one at a time (window length, first date today / +30 / +32, India time, slots, validation, rate limit, IP hash, honeypot, unique key), all 17 caught; one equivalent mutant is not listed (see the script). `tests/schema.test.ts` proves the Function's table list equals migrations 0004 to 0006. `tests/dist.test.ts` has new checks of the built page (story order, exactly three nav links, no checkbox, version.json).
**Not done on purpose.** No deploy, no migration run against production (the Function also creates the table on first use, like the enquiry tables; apply `migrations/0006_call_bookings.sql` through the dashboard if you prefer to do it by hand). No e-mail or SMS to the visitor or to the owner: the booking is only stored. The owner's portrait is the one already in the repo (`rajat`, 960 x 1148, shown at its own aspect ratio): the file given for this task (`10.webp`) is a screenshot of the old live hero, not a photograph.

## 2 Nov 2026 (branch `chore/coach-site-polish-2026-11-02`, not deployed)
- Every page now links the web app manifest once, not twice. A test (`tests/dist.test.ts`, "links the web app manifest exactly once") fails on the old build and passes on the new one.
- Plain grammar fixes on the home page (see `docs/DECISIONS.md` D-13): about line, colleges heading, "Getting a Job", "successful startups", "your students want", "Program 2".
- This changelog.
- Not changed, on purpose: the live site, DNS, the IT Services site, payment code, legal pages.

## 23 Oct 2026 (live on the pages.dev address; DNS not switched)
- `7e5e334` README and preview script use the real database name.
- `b937f67` Docs: checklist with evidence, performance, runbook with live status, parity merge override, decisions, security, privacy.
- `2e9236a` In-page links land correctly (no content-visibility above anchors). Browser tests 6 of 6.
- `425e838` New tables are created on first use (the deploy token has no database rights). Old asset paths kept at the root.
- `6ee7532` JavaScript loads only when needed: 1.3 KB at first load, forms wake when near. Submit guard. Lighthouse home 97 to 100.
- `9410e20` Seen-to-fail check covers sign-in, session and the payment gate (20 of 20 caught).
- `cffa170` Forms wake on demand, fixed hero layout shift, font fallbacks. Browser tests 5 of 5.
- `3b16c19` One-page merge: Startup Coach and Student Success Workshop on one page. Booking and Razorpay path from the Coach site. E-mail sign-in (6-digit code or link). No WhatsApp.
- `422ad33` Inline CSS with CSP hash, lighter hero. Lighthouse home 95.
- `32e5d42` Optimised images. Build passes, 54 tests green.
- `fe09b2b` Seen-to-fail mutation check (10 of 10 caught) and README.
- `485d8b4` Docs: decisions, security, privacy, deploy runbook.
- `dea3812` Redirect, built-output and browser tests. Lighthouse and static serve scripts.
- `5bd49f2` Parity inventory of the old site, enquiry Function and database, React pages, tests.

# Changelog

Newest first. Dates are release dates (1 Dec 2026 unless stated). The detailed history is in docs/CHANGELOG.md.

## v1.3.1 - patch release, release date 2026-12-01 (status: not deployed)
**What.** The 1st discussion booking form now accepts Bangladesh mobile numbers (+880, 880 or 01 forms) as well as Indian ones, in the browser and on the server. Indian rules are unchanged. A Bangladesh number is stored with +880 in front; an Indian one as before (10 digits). The page, the quick answer and /llms.txt say so and ask visitors from other countries to write on WhatsApp or by e-mail.
**Not changed.** Booking rules, database schema, rate limits (they count by IP address and per day, not by phone number), price, and the hidden payment form and `/api/checkout`, which still take Indian numbers only. No e-mail or WhatsApp message is sent for this booking.
**Where.** `src/shared/booking.ts`, `src/pages/HomeSimple.tsx`, `public/llms.txt`, `package.json`, `public/version.json`, `tests/`, docs.

## v1.3.0 - minor release, release date 2026-12-01 (status: not deployed)
**What.** Owner order 1 Dec 2026: "startup.rajatsir.com - focused on Bengal, Orissa, Assam, Bangladesh markets". The page says, in plain words, that the programme is for startup founders and college students of West Bengal, Odisha (Orissa), Assam and Bangladesh: a line under the first heading, a short section "Where we focus", the page description, `/llms.txt`, and structured data (`areaServed` on a new Service entry).
**Time.** The page said "India time"; it now says "India time (IST)" and adds a quick answer: Bangladesh time is 30 minutes ahead of India time, so 11:00 AM IST is 11:30 AM in Bangladesh.
**Bangladesh booking.** The booking form accepts Indian mobile numbers only (unchanged), so the page, the quick answer and `/llms.txt` now say so and ask visitors from Bangladesh to write on WhatsApp or by e-mail (audit finding).
**Not claimed.** No office, visits, local partners, past students or local-language support. No Bengali, Odia or Assamese text. Nothing is said about how someone in Bangladesh pays (open question for the owner).
**Unchanged.** 1st discussion, Rs 1972, "Fees: as per project.", the photograph, booking rules, payment code, database, sign-in, headers, terms, privacy and refund texts.
**Build guard.** A production build now stops with a clear message when `VITE_TURNSTILE_SITEKEY` is empty or is a Cloudflare test key (`scripts/sitekey-guard.mjs`, called from `vite.config.ts`). Local builds and the tests set `ALLOW_TEST_SITEKEY=1` (`bun run build:local`, and `scripts/ensure-dist.ts`). Note: plain `bun run build` without the key now fails.
**Where.** `src/content/site.ts` (`MARKETS`), `src/pages/HomeSimple.tsx`, `src/routes.tsx`, `src/entry-server.tsx`, `src/components/CallBooking.tsx`, `public/llms.txt`, `vite.config.ts`, `scripts/sitekey-guard.mjs`, `scripts/ensure-dist.ts`, `package.json`, `public/version.json`, tests, docs.
**Tests.** `tests/dist.test.ts` (markets wording, "Odisha (Orissa)" once in the visible page, areaServed, IST and Bangladesh line, no Bengali/Odia/Assamese script, no office/partner claims), `tests/llms.test.ts`, `tests/sitekey-guard.test.ts`.

## v1.2.0 - live from 2026-12-01 (deployment 4c2d03b4)
The redesign for founders and students: first screen with the 1st discussion (30 minutes, Rs 1972), "Fees: as per project.", no payment taken on the page, programme renamed "Focussed work on Start-up Success", owner photograph unaltered, unavailable slots say "For Existing Clients". As history: before this version the call was described as a free call with a 4-week wait list; those lines were removed in 1.2.0. Earlier: 1.1.3 canonical address https://startup.rajatsir.com; 1.1.2 version.json made true; 1.1.1 /llms.txt added; 1.1.0 one-page rebuild (29 Nov 2026). Full detail: docs/CHANGELOG.md.

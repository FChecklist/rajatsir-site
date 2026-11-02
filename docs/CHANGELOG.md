# Changelog

Newest first. Dates are commit dates. What a visitor or the owner would notice, in plain words. Commit ids are from `git log`.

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

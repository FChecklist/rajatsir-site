# legal/ : draft legal texts (not approved, not served)

Since version 1.7.0 the site publishes a different, owner-approved text at /terms and /privacy, kept in `src/content/legal.ts`.
The files in this folder are the old drafts.

Status: **draft, not approved** by the owner or a lawyer. **Not served** on the site.

- `terms.frag.html`, `privacy.frag.html`, `legal-position.frag.html` are the drafts.
- Since version 1.4.5.1 (20 Dec 2026, not deployed) no route, sitemap entry, llms.txt link or footer link points at them.
  Routing: `src/routes.tsx:15`. The import was removed from `src/pages/Misc.tsx`.
- The files are kept for review. Do not link them, import them from `src/`, or copy them into `public/`
  until the owner and a lawyer approve the wording.

Tests: `tests/draft-legal-removed.test.ts` checks that the served output has no route, no link and no sitemap
entry for them.

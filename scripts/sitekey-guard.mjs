// Deploy guard (v1.3.0): a production build must not ship without the real Turnstile site key.
// Without VITE_TURNSTILE_SITEKEY the code falls back to Cloudflare's always-pass TEST key, which would let bots through.
// Local builds and the test suite say so on purpose with ALLOW_TEST_SITEKEY=1 (scripts/ensure-dist.ts and `bun run build:local` do).
const CLOUDFLARE_TEST_KEY = /^[123]x0{10,}/ // Cloudflare's published always-pass / always-block / challenge test keys

/** Returns '' when the build may go on, otherwise the reason it must stop. */
export function sitekeyProblem(key, allowTest) {
  if (allowTest === '1') return ''
  const k = (key ?? '').trim()
  if (!k) return 'VITE_TURNSTILE_SITEKEY is empty. A production build needs the real public Turnstile site key (docs/DEPLOY-RUNBOOK.md). For a local build only, run `bun run build:local`.'
  if (CLOUDFLARE_TEST_KEY.test(k)) return 'VITE_TURNSTILE_SITEKEY is a Cloudflare TEST key. A production build needs the real public site key.'
  return ''
}

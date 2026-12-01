// bun test preload: the tests in tests/dist.test.ts and tests/llms.test.ts read dist/ (the real build output).
// bun test sets NODE_ENV=test, which makes vite bundle React in development mode (a >400 KB chunk), so the build is run with NODE_ENV=production.
// On a clean checkout dist/ does not exist, so build it once, with a printed reason. An existing dist/ is left alone:
// rebuild yourself (`bun run build`) after changing the site. Set SKIP_ENSURE_DIST=1 to turn this off.
import { existsSync } from 'node:fs'

if (!existsSync('dist/index.html') && !process.env.SKIP_ENSURE_DIST) {
  console.warn('[ensure-dist] dist/index.html is missing: running `bun run build` (needed by tests/dist.test.ts and tests/llms.test.ts)')
  const r = Bun.spawnSync(['bun', 'run', 'build'], { stdout: 'inherit', stderr: 'inherit', env: { ...process.env, NODE_ENV: 'production', ALLOW_TEST_SITEKEY: '1' } })
  if (r.exitCode !== 0) throw new Error('[ensure-dist] `bun run build` failed with exit code ' + r.exitCode)
}

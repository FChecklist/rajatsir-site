import { defineConfig } from '@playwright/test'

// One smoke spec, run only under C:/ct/heavy.lock. The site is served by wrangler pages dev
// (static files + the real Function + a local D1), so the form test exercises the real code path.
export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8788', trace: 'off', screenshot: 'off' },
  projects: [{ name: 'chromium', use: { browserName: 'chromium', channel: 'chrome' } }], // the installed Chrome: no browser download
})

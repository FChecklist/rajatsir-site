// Project: RAJATSIR (rajatsir-site) | Version: 1.7.8 | Change ID: CHG-RAJATSIR-20261229-SIGNIN | Date: 2026-12-29
// The browser test of the forms (e2e/forms.spec.ts), light enough for GitHub: it needs only the built dist/ folder
// (run `bun run build:local` first), a small static server and the installed Chrome. No database, no e-mail, no secret.
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: 'forms.spec.ts',
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:8791', serviceWorkers: 'block' },
  webServer: { command: 'node scripts/serve-dist.mjs 8791', url: 'http://127.0.0.1:8791', reuseExistingServer: false },
  projects: [{ name: 'chrome', use: { browserName: 'chromium', channel: 'chrome' } }],
})

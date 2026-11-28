import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { spawnSync } from 'node:child_process'

// Runs against `wrangler pages dev` (static pages + the real Functions + a local D1), so the whole
// path is real except Razorpay (no keys locally) and e-mail (written to the outbox_emails table).
const WRANGLER = 'C:/ct/tools/wrangler3/node_modules/wrangler/bin/wrangler.js'
const DB = 'rajat-startup-coach-ledger'
const sql = (q: string): Record<string, unknown>[] => {
  const r = spawnSync(process.execPath, [WRANGLER, 'd1', 'execute', DB, '--local', '--command', q, '--json'], { encoding: 'utf8' })
  const j = JSON.parse(r.stdout.slice(r.stdout.indexOf('[')))
  return j[0].results
}
const lastMail = (to: string) => sql(`SELECT subject, body FROM outbox_emails WHERE to_addr='${to}' ORDER BY id DESC LIMIT 1`)[0] as { subject: string; body: string }

test.beforeAll(() => {
  sql('DELETE FROM rate_hits') // earlier runs share one local address; the real limits are covered by bun test
  sql("DELETE FROM enquiries WHERE email LIKE 'pw.%'")
})

const live = (page: Page, island: 'enquiry' | 'booking') => page.waitForSelector(`[data-island="${island}"][data-hydrated]`, { timeout: 30_000 })

async function askForCode(page: Page, email: string, scope = '#contact') {
  await live(page, scope === '#book' ? 'booking' : 'enquiry')
  const area = page.locator(scope)
  await area.getByLabel('Your e-mail').fill(email)
  await area.getByRole('button', { name: 'E-mail me the code' }).click()
  await expect(area.getByText('We sent an e-mail to')).toBeVisible({ timeout: 45_000 }) // the bot check is a real network call
}

test('home is one page with both products; legacy URLs redirect; no WhatsApp', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Founders know what they want')
  for (const id of ['founders', 'book', 'colleges', 'about', 'contact', 'faq', 'programme']) await expect(page.locator('#' + id)).toHaveCount(1)
  expect(await page.locator('a[href*="wa.me"], a[href*="whatsapp"]').count()).toBe(0)
  const r = await page.request.get('/about-rajatsir.php', { maxRedirects: 0 })
  expect(r.status()).toBe(301)
  expect(r.headers()['location']).toContain('/#about')
  expect((await page.request.get('/blog', { maxRedirects: 0 })).status()).toBe(301)
  expect((await page.request.get('/api/enquiry')).status()).toBe(405)
})

test('in-page links land on their section (the page must not shift under them)', async ({ page }) => {
  for (const id of ['founders', 'book', 'colleges', 'about', 'contact']) {
    await page.goto('/#' + id)
    await page.waitForTimeout(1500)
    const top = await page.locator('#' + id).evaluate((el) => Math.round(el.getBoundingClientRect().top))
    expect({ id, onScreen: top > -120 && top < 400 }).toEqual({ id, onScreen: true })
  }
})

test('college enquiry: e-mail is verified with the 6-digit code, then the request is stored and e-mailed', async ({ page }) => {
  await page.goto('/#contact')
  await expect(page.locator('#contact').getByRole('button', { name: 'Send', exact: true })).toBeHidden() // the form is hidden until the e-mail is verified
  await askForCode(page, 'pw.college@example.com')
  const m = lastMail('pw.college@example.com')
  const code = m.subject.match(/(\d{6})/)![1]!
  const c = page.locator('#contact')
  await c.getByLabel('6-digit code').fill(code)
  await c.getByRole('button', { name: 'Verify', exact: true }).click()
  await expect(c.getByText('E-mail verified')).toBeVisible()
  await c.getByLabel('Your name').fill('Playwright Test')
  await c.getByLabel('Your phone number').fill('9876543210')
  await c.getByLabel('Your institute name').fill('Test Institute')
  await c.getByLabel('Student').check()
  await c.getByLabel('Leave a comment here').fill('Smoke test message')
  await c.getByLabel(/I agree that Rajat Sir may contact me/).check()
  await c.getByRole('button', { name: 'Send', exact: true }).click()
  await page.waitForURL('**/thank-you', { timeout: 30_000 })
  const rows = sql(`SELECT name, email, institute, email_status FROM enquiries WHERE email='pw.college@example.com'`)
  expect(rows.length).toBe(1)
  expect(rows[0]).toMatchObject({ name: 'Playwright Test', institute: 'Test Institute', email_status: 'stub' })
  expect(lastMail('rajatsiroffice@gmail.com').body).toContain('Smoke test message')
})

test('sign-in LINK works too, and the browser stays signed in after a reload', async ({ page }) => {
  await page.goto('/#contact')
  await askForCode(page, 'pw.link@example.com')
  const link = lastMail('pw.link@example.com').body.match(/https?:\/\/\S+/)![0]
  await page.goto(link) // what a click in the e-mail does
  await expect(page).toHaveURL(/signin=ok/)
  await expect(page.getByText('E-mail verified').first()).toBeVisible()
  await page.reload()
  await live(page, 'enquiry') // the form wakes up when it is near the screen
  await expect(page.getByText('pw.link@example.com').first()).toBeVisible() // the cookie keeps it alive
  await page.goto(link) // second use of the same link must not sign anyone in again
  expect(sql(`SELECT used_ms FROM email_login WHERE email='pw.link@example.com'`)[0]!.used_ms).toBeGreaterThan(0)
})

test('booking: pay form appears only after e-mail verification; without Razorpay keys it fails politely', async ({ page }) => {
  await page.goto('/#book')
  await expect(page.locator('#pay')).toBeHidden()
  await askForCode(page, 'pw.buyer@example.com', '#book')
  const code = lastMail('pw.buyer@example.com').subject.match(/(\d{6})/)![1]!
  await page.locator('#book').getByLabel('6-digit code').fill(code)
  await page.locator('#book').getByRole('button', { name: 'Verify', exact: true }).click()
  await expect(page.locator('#pay')).toBeVisible()
  await page.locator('#f-name').fill('Asha Rao')
  await page.locator('#f-startup').fill('FreshCart')
  await page.locator('#f-phone').fill('9876543210')
  await page.locator('#f-qty').selectOption('2')
  await expect(page.locator('#go')).toContainText('₹39,998')
  await page.locator('#go').click() // no consent yet: guided message, not a payment
  await expect(page.getByText('Please tick the three boxes')).toBeVisible()
  for (const id of ['consent_a', 'consent_b', 'consent_c']) await page.locator('#' + id).check()
  await page.waitForTimeout(2600) // the form must have been open for a believable time
  await page.locator('#go').click()
  await expect(page.getByText('Online payment is not open just yet')).toBeVisible({ timeout: 20_000 })
})

test('axe finds no serious or critical accessibility violations on the key pages', async ({ page }) => {
  for (const path of ['/', '/pricing', '/privacy', '/terms']) {
    await page.goto(path)
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(bad.map((v) => `${path}: ${v.id} (${v.nodes.length}) ${v.nodes.slice(0, 4).map((n) => n.html.slice(0, 70)).join(" | ")}`)).toEqual([])
  }
})

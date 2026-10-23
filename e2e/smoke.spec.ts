import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('home renders, legacy URL redirects, contact form submits through the real Function and D1', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Student Success Workshop')

  const r = await page.request.get('/about-rajatsir.php', { maxRedirects: 0 })
  expect(r.status()).toBe(301)
  expect(r.headers()['location']).toContain('/about')

  await page.goto('/contact')
  await page.getByLabel('Your name').fill('Playwright Test')
  await page.getByLabel('Your e-mail').fill('pw@college.test')
  await page.getByLabel('Your phone number').fill('9876543210')
  await page.getByLabel('Your institute name').fill('Test Institute')
  await page.getByLabel('Student').check()
  await page.getByLabel('Leave a comment here').fill('Smoke test message')
  await page.getByLabel(/I agree/).check()
  // Cloudflare's always-pass test widget supplies the token; give it time, then send.
  await page.locator('.turnstile iframe').waitFor({ state: 'attached', timeout: 20_000 }).catch(() => {})
  await page.waitForTimeout(2500)
  await page.getByRole('button', { name: 'Send' }).click()
  await page.waitForURL('**/thank-you', { timeout: 30_000 })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you')
})

test('axe finds no serious or critical accessibility violations on the key pages', async ({ page }) => {
  for (const path of ['/', '/about', '/what-investors-want', '/contact', '/appointment']) {
    await page.goto(path)
    const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(bad.map((v) => `${path}: ${v.id} (${v.nodes.length})`)).toEqual([])
  }
})

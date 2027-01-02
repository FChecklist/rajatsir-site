// Project: RAJATSIR (rajatsir-site) | Date: 2027-01-02
// Purpose: owner order: a marketing page with no login. In a real Chrome, the founder section offers only an e-mail button:
// no sign-in box, no booking form, and the page asks the server for nothing.
import { expect, test } from '@playwright/test'

test('no sign-in and no form; the contact button opens an e-mail; no /api/ call', async ({ page }) => {
  const api: string[] = []
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) api.push(r.url())
  })
  await page.goto('/#book')
  await expect(page.locator('#book').getByRole('link', { name: 'E-mail Rajat Sir to book a call' })).toHaveAttribute('href', 'mailto:with@rajatsir.com?subject=Booking')
  await expect(page.locator('form, input, [data-island]')).toHaveCount(0)
  await page.locator('#book').click()
  await page.waitForLoadState('networkidle')
  expect(api).toEqual([])
})

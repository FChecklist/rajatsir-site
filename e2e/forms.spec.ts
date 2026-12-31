// Project: RAJATSIR (rajatsir-site) | Version: 1.7.8 | Change ID: CHG-RAJATSIR-20261229-SIGNIN | Date: 2026-12-29
// Purpose: press the sign-in and booking buttons in a real Chrome, the way a visitor who is not signed in does.
// Every server call and the bot check are answered by this file, so no e-mail can be sent and nothing is stored.
import { expect, test, type Page } from '@playwright/test'
import { windowDates } from '../src/shared/booking'

/** Stands in for the server and the bot check, and notes down what the page sends. */
async function fakeServer(page: Page) {
  const sent: { path: string; body: Record<string, unknown> }[] = []
  let signedIn: string | null = null
  await page.route('https://challenges.cloudflare.com/**', (r) =>
    r.fulfill({ contentType: 'text/javascript', body: "window.turnstile={render:(el,o)=>{o.callback('test-token');return 'w'},reset(){}}" }),
  )
  await page.route('**/api/**', (r) => {
    const req = r.request()
    const path = new URL(req.url()).pathname
    if (req.method() === 'POST') sent.push({ path, body: (req.postDataJSON() ?? {}) as Record<string, unknown> })
    if (path === '/api/auth/me') return r.fulfill({ json: { ok: true, email: signedIn } })
    if (path === '/api/auth/verify') {
      signedIn = String(req.postDataJSON().email)
      return r.fulfill({ json: { ok: true, email: signedIn } })
    }
    if (path === '/api/booking' && req.method() === 'GET') return r.fulfill({ json: { ok: true, days: [{ date: windowDates(new Date())[0], slots: [{ key: '11:00', label: '11:00 to 11:30 AM', state: 'available' }] }] } })
    if (path === '/api/booking') return r.fulfill({ json: { ok: true, ref: 'TEST-1', mailed: false } })
    return r.fulfill({ json: { ok: true } })
  })
  return sent
}

/** Opens the booking section and waits until its form is ready to be used. */
async function openBooking(page: Page) {
  await page.goto('/#book')
  await page.locator('#book').scrollIntoViewIfNeeded()
  await page.waitForSelector('[data-island="call"][data-hydrated]')
}

/** E-mail, then code: the two presses a new visitor makes. Neither may reload the page. */
async function signIn(page: Page) {
  const area = page.locator('#book')
  await area.getByRole('button', { name: 'Next' }).click()
  const address = page.url()
  await area.locator('.verify input[type="email"]').fill('visitor@example.com')
  await area.getByRole('button', { name: 'E-mail me the code' }).click()
  await expect(area.getByText('We sent an e-mail to')).toBeVisible()
  await area.getByLabel('6-digit code').fill('123456')
  await area.getByRole('button', { name: 'Verify', exact: true }).click()
  // Once verified, the booking section takes the sign-in box away and opens the booking button.
  await expect(area.locator('.verify')).toHaveCount(0)
  await expect(area.getByRole('button', { name: 'Book my 1st discussion' })).toBeEnabled()
  expect(page.url()).toBe(address)
}

test('booking: a visitor who is not signed in gets the code, verifies it and books', async ({ page }) => {
  const sent = await fakeServer(page)
  await openBooking(page)
  await expect(page.locator('#book').getByRole('button', { name: 'Next' })).toBeVisible()
  expect(await page.locator('form form').count()).toBe(0) // a form inside a form does not work in a browser
  await signIn(page)
  const book = page.locator('#book')
  await book.getByLabel('Your name').fill('Test Visitor')
  await expect(book.getByLabel('Country code of the mobile number')).toHaveValue('IN')
  await book.getByLabel('Your mobile number').fill('9876543210')
  await book.getByLabel('Your e-mail').fill('visitor@example.com')
  await book.getByRole('button', { name: 'Book my 1st discussion' }).click()
  await expect(book.getByText('TEST-1')).toBeVisible()
  expect(sent.find((s) => s.path === '/api/booking')?.body.mobile).toBe('+91 9876543210')
  // The printed slip holds the confirmation card and nothing else of the page.
  await page.emulateMedia({ media: 'print' })
  await expect(book.getByText('TEST-1')).toBeVisible()
  await expect(page.locator('h1')).toBeHidden()
  await expect(page.locator('#college')).toBeHidden()
  await expect(page.locator('footer')).toBeHidden()
  await expect(book.getByRole('button', { name: 'Share' })).toBeHidden()
  if (process.env.SLIP_PDF) await page.pdf({ path: process.env.SLIP_PDF, format: 'A4' })
  await page.emulateMedia({ media: 'screen' })
  expect(sent.map((s) => s.path)).toEqual(['/api/auth/start', '/api/auth/verify', '/api/booking'])
  expect(sent[0]!.body).toMatchObject({ email: 'visitor@example.com', next: 'book' })
  expect(sent[1]!.body).toMatchObject({ code: '123456' })
})

test('booking: typed details stay after a refresh', async ({ page }) => {
  await fakeServer(page)
  await openBooking(page)
  await signIn(page)
  await page.locator('#book').getByLabel('Your name').fill('Test Visitor')
  await page.locator('#book').getByLabel('Your mobile number').fill('9876543210')
  await page.reload()
  await openBooking(page)
  await expect(page.locator('#book').getByLabel('Your name')).toHaveValue('Test Visitor')
  await expect(page.locator('#book').getByLabel('Your mobile number')).toHaveValue('9876543210')
})

test('booking: the Enter key in the sign-in box sends the code too', async ({ page }) => {
  const sent = await fakeServer(page)
  await openBooking(page)
  await page.locator('#book').getByRole('button', { name: 'Next' }).click()
  const box = page.locator('#book .verify input[type="email"]')
  await box.fill('visitor@example.com')
  await box.press('Enter')
  await expect(page.locator('#book').getByText('We sent an e-mail to')).toBeVisible()
  expect(sent.map((s) => s.path)).toEqual(['/api/auth/start'])
})

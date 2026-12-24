// Project: RAJATSIR | Version: 1.5.1 | Change ID: WO-19 | Date: 2026-12-24
// Purpose: the legal pages name the payee, the sitemap lists them, and the price is shown with the rupee sign. Reads the real build in dist/.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const raw = (f: string) => readFileSync('dist/' + f, 'utf8')
const text = (f: string) => raw(f).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('WO-19: legal pages, sitemap, price', () => {
  for (const p of ['terms', 'legal-position', 'privacy']) {
    test(`/${p} is built, is in the sitemap and names the payee once`, () => {
      expect(text(p + '.html').split('Paid online through Razorpay to IT Services by Rajat Agarwal.').length).toBe(2)
      expect(text(p + '.html')).toContain('Version 2026-12-24.')
      expect(raw('sitemap.xml')).toContain(`<loc>https://startup.rajatsir.com/${p}</loc>`)
    })
  }
  test('the home page shows the price with the rupee sign, then "as per project"', () => {
    expect(text('index.html')).toContain('1st discussion: ₹1,972. After that, as per project.')
    expect(text('index.html')).not.toMatch(/19,?999|\bfree\b|\bRs\b/i)
  })
})

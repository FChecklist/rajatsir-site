// Project: RAJATSIR (rajatsir-site) | Version: 1.7.0 | Change ID: CHG-RAJATSIR-20261224-LEGAL | Date: 2026-12-24
// Purpose: /terms and /privacy are built, linked and listed, and carry the reconciled wording. Run `bun run build` first.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const read = (f: string) => readFileSync('dist/' + f, 'utf8')
const text = (f: string) => read(f).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')

describe('public legal pages', () => {
  test('the Terms carry the reconciled wording', () => {
    const t = text('terms.html')
    expect(t).toContain('"You" means anyone who uses this website, sends an enquiry or books a Discussion. By using this website or booking a Discussion, you agree to these Terms.')
    expect(t).toContain('your project, your deck (if you have one) and where you are stuck.')
  })
  test('the Privacy Notice carries the reconciled wording', () => {
    const t = text('privacy.html')
    expect(t).toContain('keyed hash of your connection (IP) address')
    expect(t).toContain('corrected, completed, updated or deleted')
    expect(t).toContain('or raise a grievance (subject "Grievance")')
    expect(t).toContain('with@rajatsir.com')
  })
  test('both are in the sitemap and every footer, with no tick box or button on the pages', () => {
    for (const p of ['terms', 'privacy']) expect(read('sitemap.xml')).toContain('<loc>https://startup.rajatsir.com/' + p + '</loc>')
    for (const f of ['index.html', 'terms.html', 'privacy.html', '404.html']) {
      for (const p of ['/terms', '/privacy']) expect(read(f)).toContain('href="' + p + '"')
    }
    for (const f of ['terms.html', 'privacy.html']) expect(read(f).match(/<main[\s\S]*<\/main>/)![0]).not.toMatch(/<input|<button/)
  })
})

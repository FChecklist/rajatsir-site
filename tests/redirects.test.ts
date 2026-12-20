import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { ROUTES } from '../src/routes'

const rules = readFileSync('public/_redirects', 'utf8')
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
  .map((l) => l.split(/\s+/))
const target = (from: string) => rules.find((r) => r[0] === from)

// Every path the original site served or linked (docs/PARITY.md section 1).
const LEGACY: Record<string, string> = {
  '/index': '/',
  '/index.php': '/',
  '/about': '/#about',
  '/about-rajatsir.php': '/#about',
  '/Achieve_Rs_1_Crore_First.php': '/#founders',
  '/what-investors-want': '/#founders',
  '/services': '/#founders',
  '/service-details': '/#founders',
  '/blog': '/',
  '/testimonials': '/',
  '/contact': '/#contact',
  '/appointment': '/#contact',
  '/mailer': '/#contact',
  '/captcha.php': '/#contact',
}

describe('legacy URLs', () => {
  for (const [from, to] of Object.entries(LEGACY)) {
    test(`${from} is 301-mapped to ${to}`, () => {
      const r = target(from)
      expect(r).toBeDefined()
      expect(r![1]).toBe(to)
      expect(r![2]).toBe('301')
    })
  }
  test('paths that still exist as real pages are NOT redirected away', () => {
    // 1.4.5.1: the draft legal pages are removed from routing, so they have no redirect either (they answer with the not-found page).
    for (const p of ['/']) expect(target(p)).toBeUndefined()
    // /pricing is removed (14 Dec 2026, no product). It has NO redirect: owner decision, listed in BLOCKERS.
  })
  test('every redirect target is a real pre-rendered route', () => {
    const paths = new Set(ROUTES.map((r) => r.path))
    for (const r of rules) if (!r[0]!.endsWith('*')) expect(paths.has(r[1]!.split('#')[0]!)).toBe(true)
  })
  test('no redirect loops', () => {
    for (const r of rules) expect(target(r[1]!.split('#')[0]!)).toBeUndefined()
  })
})

// /llms.txt: present in the built dist, honest, and not swallowed by the app page. Run `bun run build` first.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { ROUTES } from '../src/routes'
import { FIRST_DISCUSSION_INR, money, SITE, CONTACT } from '../src/content/site'

const txt = () => readFileSync('dist/llms.txt', 'utf8')

describe('llms.txt', () => {
  test('is in dist and is plain text, not the app page', () => {
    expect(existsSync('dist/llms.txt')).toBe(true)
    expect(txt().startsWith('# ')).toBe(true)
    expect(txt()).not.toContain('<html')
  })

  test('every link is an absolute canonical address of a real pre-rendered page', () => {
    const links = [...txt().matchAll(/\]\((https?:[^)]+)\)/g)].map((m) => m[1])
    expect(links.length).toBeGreaterThan(0)
    for (const l of links as string[]) {
      expect(l.startsWith(SITE.origin)).toBe(true)
      const path = l.slice(SITE.origin.length) || '/'
      const route = ROUTES.find((r) => r.path === path)
      expect(route).toBeDefined()
      expect(route!.noindex).toBeFalsy()
      expect(existsSync('dist/' + route!.file)).toBe(true)
      expect(readFileSync('dist/' + route!.file, 'utf8')).toContain(`<link rel="canonical" href="${l}">`)
      expect(readFileSync('dist/sitemap.xml', 'utf8')).toContain(`<loc>${l}</loc>`)
    }
  })

  test('prices match the source content: one price, the 1st discussion, written with the rupee sign (v1.4.0, RS-1)', () => {
    expect(txt()).toContain(money(FIRST_DISCUSSION_INR))
    expect(txt()).toContain('Fees after that are as per project')
    expect(txt()).not.toMatch(/\bRs\.? ?\d/)
    // every rupee amount in the file also appears on the built home page and on the built pricing page
    const page = readFileSync('dist/pricing.html', 'utf8')
    const home = readFileSync('dist/index.html', 'utf8')
    const amounts = [...txt().matchAll(/₹([\d,]+)/g)].map((m) => m[1])
    expect(amounts.length).toBeGreaterThan(0)
    for (const a of amounts) {
      expect(a).toBe('1,972')
      expect(page).toContain('₹' + a)
      expect(home).toContain('₹' + a)
    }
  })

  test('the old programme is gone from llms.txt: no 19,999, no seats, no refund-back targets, no Proof Forge', () => {
    expect(txt()).not.toMatch(/19,?999|39,?998|59,?997|79,?996|99,?995|9,?999|\bseats?\b|Proof Forge|earned back|earn the fee back/i)
  })

  test('the 1st discussion fee and the no-payment line are stated; nothing says the call is free', () => {
    expect(txt()).toContain('₹1,972')
    expect(txt()).toContain('Fees: as per project.')
    expect(txt()).toContain('No payment is taken')
    expect(txt()).not.toMatch(/\bfree\b|wait list|Raise funds successfully/i)
  })

  test('v1.3.0: names the four places once with (Orissa), India time with IST, Bangladesh 30 minutes ahead, no invented claims', () => {
    const t = txt()
    expect(t).toContain('West Bengal, Odisha (Orissa), Assam and Bangladesh')
    expect(t).toContain('India time (IST)')
    expect(t).toContain('Bangladesh time is 30 minutes ahead of India time')
    expect(t).toContain('The booking form takes Indian and Bangladesh mobile numbers.')
    expect(t).not.toMatch(/[ঀ-৿଀-୿]/)
    expect(t).not.toMatch(/\b(our|an|local|regional) offices?\b|partner|past students|Bengali|Assamese/i)
  })

  test('says nothing new: no contact details, no private routes, no promises', () => {
    const t = txt()
    expect(t).not.toContain(CONTACT.email)
    expect(t).not.toContain('96503')
    expect(t).not.toMatch(/@|\/api\/|\/owner|\/auth|thank-you|offline/)
    expect(t).not.toMatch(/guarantee/i)
  })

  test('_headers serves /llms.txt as text/plain and keeps the global rules', () => {
    const h = readFileSync('public/_headers', 'utf8')
    expect(h).toMatch(/^\/llms\.txt\n(?:  .+\n)*  Content-Type: text\/plain; charset=utf-8/m)
    for (const k of ['X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY', 'Content-Security-Policy:']) expect(h).toContain(k)
    expect(readFileSync('dist/_headers', 'utf8')).toContain('/llms.txt')
  })

  test('no redirect rule and no service-worker fallback can turn /llms.txt into the app page', () => {
    const rules = readFileSync('public/_redirects', 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    for (const r of rules) {
      const from = r.split(/\s+/)[0] ?? ''
      // '*' is the only wildcard in _redirects; compare the literal parts in order
      const parts: string[] = from.split('*')
      const wild = parts.length > 1
      const hit = wild ? '/llms.txt'.startsWith(parts[0]!) && '/llms.txt'.endsWith(parts[parts.length - 1]!) : from === '/llms.txt'
      expect(hit).toBe(false)
    }
    expect(readFileSync('vite.config.ts', 'utf8')).toContain('navigateFallback: null')
    const sw = readFileSync('dist/sw.js', 'utf8')
    expect(sw).not.toContain('llms.txt')
    expect(sw).not.toContain('createHandlerBoundToURL')
  })
})

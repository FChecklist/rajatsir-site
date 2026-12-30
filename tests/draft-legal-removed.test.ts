// Project: RAJATSIR (rajatsir-site) | Version: 1.7.0 | Change ID: CHG-RAJATSIR-20261224-LEGAL | Date: 2026-12-24
// Purpose: the old draft legal texts and the Legal Position page are not served, and the built output and the served
// source carry no personal contact details. Since 1.7.0 /terms and /privacy are public with the approved text. Reads the real build in dist/ (run `bun run build` first).
// The contact patterns here are generic on purpose: no real contact value is written in this file.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { NOT_FOUND, ROUTES, findRoute } from '../src/routes'

const DRAFT_PATHS = ['/legal-position']
const DRAFT_FILES = ['legal-position.html']

// Generic patterns: an Indian mobile number (optional +91 or 91), an e-mail at gmail.com, and a WhatsApp short link.
const INDIAN_MOBILE = /(?<!\d)(?:\+?91[\s()-]*)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/
const GMAIL = /gmail\.com/i
const WA_ME = /wa\.me/i

const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
const isText = (f: string) => /\.(html|txt|xml|json|js|css|ts|tsx|svg|webmanifest|mjs)$/.test(f)

// What a visitor can reach: the source that is served (src/, public/, index.html) and the built output (dist/).
const SERVED = [...walk('src'), ...walk('public').filter(isText), 'index.html', ...walk('dist').filter(isText)]

// Visible text of an HTML string, so a sentence is found even when tags or entities split it.
const plain = (s: string) =>
  s.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;|&apos;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')

describe('1.7.0: the old draft text is not served', () => {
  test('no sentence found only in an old draft appears in a built page or in the served source', () => {
    const approved = plain(readFileSync('src/content/legal.ts', 'utf8'))
    const served = SERVED.map((f) => [f, plain(readFileSync(f, 'utf8'))] as const)
    for (const d of ['terms.frag.html', 'privacy.frag.html', 'legal-position.frag.html']) {
      // A sentence the approved text also uses is not evidence of the draft, so it is left out.
      const only = plain(readFileSync('legal/' + d, 'utf8')).split(/(?<=\.) /).map((s) => s.trim()).filter((s) => s.length >= 60 && !approved.includes(s))
      expect(only.length).toBeGreaterThan(5)
      for (const s of only) expect([d, served.find(([, t]) => t.includes(s))?.[0] ?? null, s]).toEqual([d, null, s])
    }
  })
})

describe('1.4.5.1: the Legal Position page is not served', () => {
  test('the draft path is not in the route table', () => {
    const paths = ROUTES.map((r) => r.path)
    for (const p of DRAFT_PATHS) expect(paths).not.toContain(p)
  })

  test('the draft path resolves to the not-found page', () => {
    for (const p of DRAFT_PATHS) expect(findRoute(p)).toBe(NOT_FOUND)
  })

  test('no draft HTML file is built, and the normal not-found page is built', () => {
    for (const f of DRAFT_FILES) expect(existsSync(join('dist', f))).toBe(false)
    expect(existsSync('dist/404.html')).toBe(true)
    expect(readFileSync('dist/404.html', 'utf8')).toContain('That page is not here')
  })

  test('no built page links to a draft path', () => {
    for (const f of readdirSync('dist').filter((n) => n.endsWith('.html'))) {
      const html = readFileSync(join('dist', f), 'utf8')
      for (const p of DRAFT_PATHS) {
        expect([f, html.includes(`href="${p}"`)]).toEqual([f, false])
        expect([f, html.includes(`href="${p}.html"`)]).toEqual([f, false])
      }
    }
  })

  test('the sitemap does not list a draft path', () => {
    const sm = readFileSync('dist/sitemap.xml', 'utf8')
    for (const p of DRAFT_PATHS) expect(sm).not.toContain(`<loc>https://startup.rajatsir.com${p}</loc>`)
  })

  test('llms.txt (source and built) does not link or name a draft path', () => {
    for (const f of ['public/llms.txt', 'dist/llms.txt']) {
      const t = readFileSync(f, 'utf8')
      for (const p of DRAFT_PATHS) expect([f, t.includes(p)]).toEqual([f, false])
    }
  })
})

describe('1.4.5.1: no Indian mobile number, gmail.com address or wa.me link in the served source or the built output', () => {
  test('the scan reaches the real files (it fails if the list is empty or misses the home page)', () => {
    expect(SERVED.length).toBeGreaterThan(20)
    expect(SERVED).toContain('dist/index.html')
    expect(SERVED).toContain('src/content/site.ts')
  })

  test('no Indian mobile number pattern', () => {
    for (const f of SERVED) expect([f, INDIAN_MOBILE.test(readFileSync(f, 'utf8'))]).toEqual([f, false])
  })

  test('no gmail.com address', () => {
    for (const f of SERVED) expect([f, GMAIL.test(readFileSync(f, 'utf8'))]).toEqual([f, false])
  })

  test('no wa.me (WhatsApp) link', () => {
    for (const f of SERVED) expect([f, WA_ME.test(readFileSync(f, 'utf8'))]).toEqual([f, false])
  })

  test('the patterns fire on fake fixtures (so a clean result above means something)', () => {
    expect(INDIAN_MOBILE.test('call 98765 43210 now')).toBe(true)
    expect(INDIAN_MOBILE.test('+91 98765-43210')).toBe(true)
    expect(INDIAN_MOBILE.test('ref 1972 and 1234567890')).toBe(false)
    expect(GMAIL.test('name@gmail.com')).toBe(true)
    expect(WA_ME.test('https://wa.me/910000000000')).toBe(true)
  })
})

describe('1.4.5.1: the drafts stay in legal/, outside the served tree', () => {
  test('legal/ keeps the three drafts and a README that says draft, not approved, not served', () => {
    for (const f of ['terms.frag.html', 'privacy.frag.html', 'legal-position.frag.html']) expect(existsSync('legal/' + f)).toBe(true)
    const readme = readFileSync('legal/README.md', 'utf8')
    expect(readme).toMatch(/draft/i)
    expect(readme).toMatch(/not approved/i)
    expect(readme).toMatch(/not served/i)
  })

  test('no source file imports a draft from legal/', () => {
    for (const f of walk('src')) expect([f, /legal\/[\w-]+\.frag\.html/.test(readFileSync(f, 'utf8'))]).toEqual([f, false])
  })
})

describe('1.4.5.1: no visible claim relies on the unapproved drafts, and no placeholder text is shown', () => {
  test('llms.txt has no "not sold" or "never sold" claim, no cookie line and no number of days', () => {
    for (const f of ['public/llms.txt', 'dist/llms.txt']) {
      const t = readFileSync(f, 'utf8')
      // A number of days is a retention claim only when a keep, delete or retain word sits next to it.
      const KEEP = /(kept|keep|retain|retention|delet\w*)[^.]{0,80}\b\d+ days\b|\b\d+ days\b[^.]{0,80}(kept|keep|retain|retention|delet\w*)/i
      expect([f, t.match(/not sold|never sold|cookie/i)?.[0] ?? null]).toEqual([f, null])
      expect([f, t.match(KEEP)?.[0] ?? null]).toEqual([f, null])
    }
  })

  test('version.json names version 1.7.11, keeps the 1.4.5.1 note and carries no number of days', () => {
    const v = JSON.parse(readFileSync('public/version.json', 'utf8')) as { version: string; status: string; notes: string }
    expect(v.version).toBe('1.7.11')
    expect(v.status).toContain('1.4.5.1')
    expect(v.notes).toContain('v1.4.5.1 ')
    expect(v.notes).not.toMatch(/\b\d+ days\b/)
  })

  test('no built page shows approval-pending, TODO, lorem or [insert placeholder text (five patterns)', () => {
    for (const f of readdirSync('dist').filter((n) => n.endsWith('.html'))) {
      const html = readFileSync(join('dist', f), 'utf8')
      expect([f, html.match(/owner to approve|to be approved|TODO|lorem ipsum|\[insert/i)?.[0] ?? null]).toEqual([f, null])
    }
  })

  test('the served source has no "write to us", "by e-mail", "write on WhatsApp" or approval wording (the approved legal text aside)', () => {
    const BANNED = /write to us|by e-mail|write on WhatsApp|to approve|TODO/i
    for (const f of walk('src').filter((n) => /\.(ts|tsx)$/.test(n) && !n.endsWith('legal.ts'))) {
      expect([f, readFileSync(f, 'utf8').match(BANNED)?.[0] ?? null]).toEqual([f, null])
    }
  })
})

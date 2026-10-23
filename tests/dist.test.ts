// Runs against the real build output: `bun run build` first, then `bun test`.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { ROUTES } from '../src/routes'

const read = (f: string) => readFileSync(join('dist', f), 'utf8')

describe('pre-rendered output', () => {
  test('dist exists (run `bun run build` first)', () => expect(existsSync('dist/index.html')).toBe(true))

  for (const r of ROUTES) {
    test(`${r.path}: real content in static HTML, own title and description`, () => {
      const html = read(r.file)
      expect(html).toContain(`<title>${r.title.replace(/&/g, '&amp;')}</title>`)
      expect(html).toContain('name="description"')
      expect(html).toMatch(/<h1[ >]/)
      expect(html).toContain('<main id="main">')
      expect(html).not.toContain('<!--ssr-')
      expect(html.length).toBeGreaterThan(4000)
    })
  }

  test('home page carries the original facts', () => {
    const html = read('index.html')
    for (const s of ['Student Success Workshop', '150', 'Raise ₹1 Crore in Funding', 'Airtel, Tata, and Ola', 'Faculty-Staff']) expect(html).toContain(s)
    expect(html).toContain('https://wa.me/918527736611')
  })

  test('contact page keeps the published fee and UPI details', () => {
    const html = read('contact.html')
    for (const s of ['Rs 17,700', '9650397480@paytm', '$299', 'HDFCINBB', 'https://paypal.me/rajatsir']) expect(html).toContain(s)
  })

  test('no third-party libraries or trackers are referenced', () => {
    const all = ROUTES.map((r) => read(r.file)).join('\n').toLowerCase()
    for (const bad of ['googletagmanager', 'recaptcha', 'bootstrap', 'font-awesome', 'jquery', 'cdn.jsdelivr', 'chiper-react.vercel.app']) {
      expect(all).not.toContain(bad)
    }
  })

  test('every internal link points at a real page or file', () => {
    const real = new Set(ROUTES.map((r) => r.path))
    for (const r of ROUTES) {
      for (const m of read(r.file).matchAll(/href="(\/[^"#?]*)/g)) {
        const p = m[1]!
        if (p.startsWith('/assets/') || p.startsWith('/icons/') || p.startsWith('/img/') || p === '/manifest.webmanifest') continue
        expect({ page: r.path, link: p, ok: real.has(p) }).toEqual({ page: r.path, link: p, ok: true })
      }
    }
  })

  test('every <img> has width, height and alt, and every referenced image file exists', () => {
    for (const r of ROUTES) {
      const html = read(r.file)
      for (const m of html.matchAll(/<img [^>]*>/g)) {
        expect(m[0]).toMatch(/ width="\d+"/)
        expect(m[0]).toMatch(/ height="\d+"/)
        expect(m[0]).toMatch(/ alt="/)
      }
      for (const m of html.matchAll(/\/img\/[\w-]+-\d+\.(?:avif|webp)/g)) expect(existsSync(join('dist', m[0]))).toBe(true)
    }
  })

  test('sitemap lists indexable pages only; robots points at it', () => {
    const sm = read('sitemap.xml')
    expect(sm).toContain('https://www.rajatsir.com/about')
    expect(sm).not.toContain('thank-you')
    expect(read('robots.txt')).toContain('Sitemap: https://www.rajatsir.com/sitemap.xml')
  })

  test('PWA: manifest with maskable icon, service worker, icons present', () => {
    const m = JSON.parse(read('manifest.webmanifest'))
    expect(m.theme_color).toBe('#eb7b03')
    expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true)
    expect(existsSync('dist/sw.js')).toBe(true)
    for (const i of m.icons) expect(existsSync(join('dist', i.src))).toBe(true)
  })

  test('initial JavaScript is within budget (<= 120 KB gzip)', () => {
    const html = read('index.html')
    const scripts = [
      ...html.matchAll(/<script[^>]+src="(\/assets\/[^"]+\.js)"/g),
      ...html.matchAll(/<link[^>]+modulepreload[^>]+href="(\/assets\/[^"]+\.js)"/g),
    ].map((m) => m[1]!)
    expect(scripts.length).toBeGreaterThan(0)
    const total = [...new Set(scripts)].reduce((n, s) => n + gzipSync(readFileSync(join('dist', s))).length, 0)
    console.log(`initial JS gzip: ${(total / 1024).toFixed(1)} KB`)
    expect(total).toBeLessThanOrEqual(120 * 1024)
  })

  test('no file in dist is larger than 400 KB (images are optimised)', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))
    expect(walk('dist').filter((f) => statSync(f).size > 400 * 1024)).toEqual([])
  })
})

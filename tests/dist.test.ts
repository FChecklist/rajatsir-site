/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: checks of the built pages in dist/. 1.4.6: privacy notice and llms.txt expectations follow the 18-or-older tick (audit P09-A4).
 */
// Runs against the real build output: `bun run build` first, then `bun test`.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { ROUTES } from '../src/routes'
import { SITE } from '../src/content/site'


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

  test('every page links the web app manifest exactly once', () => {
    for (const r of ROUTES) expect([...read(r.file).matchAll(/<link[^>]+rel="manifest"/g)].length).toBe(1)
  })

  const simple = test
  simple('one-page home: the owner story in order, one H1, three nav links, calendar island, no agree box', () => {
    const html = read('index.html')
    expect([...html.matchAll(/<h1[ >]/g)].length).toBe(1)
    const order = ['Founders know what they want.', 'WHY?', 'torch does not create the way', '“Focussed work on Start-up Success” is the programme designed exactly for you.', 'You know everything. Everyone gives advice. Still you are struggling.', 'Be a sceptic and do not talk to Rajat Sir.', 'Have faith and talk to Rajat Sir.', 'If you are a founder', 'If you are a student', 'What happens in the 30 minutes', 'Book your 1st discussion']
    let at = -1
    for (const s of order) {
      const i = html.indexOf(s, at + 1)
      expect({ s, found: i > at }).toEqual({ s, found: true })
      at = i
    }
    const nav = html.match(/<nav id="nav"[\s\S]*?<\/nav>/)![0]
    expect([...nav.matchAll(/<li><a [^>]*>([^<]+)<\/a><\/li>/g)].map((m) => m[1])).toEqual(['Home', 'Programme', 'Book'])
    expect(html).toContain('data-island="call"')
    expect(html).not.toMatch(/type="checkbox"/)
    expect(html).toContain('/img/rajat-960.webp')
    for (const id of ['programme', 'book', 'about', 'founders', 'colleges', 'faq']) expect(html).toContain('id="' + id + '"')
  })

  simple('owner order 1 Dec 2026: a slot that cannot be chosen says Not open for booking, not Booked', () => {
    const src = readFileSync(new URL('../src/components/CallBooking.tsx', import.meta.url), 'utf8')
    expect(src).toContain("s.state === 'available' ? 'Available' : 'Not open for booking'")
    expect(src).not.toContain("'Booked'")
  })
  simple('owner order 1 Dec 2026 (v1.3.0): focus on West Bengal, Odisha (Orissa), Assam, Bangladesh; IST; no invented claims', () => {
    const html = read('index.html')
    const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
    const meta = html.match(/name="description" content="([^"]*)"/)![1]!
    expect(meta).toContain('West Bengal, Odisha (Orissa), Assam and Bangladesh')
    expect(visible).toContain('This programme is for startup founders and college students of West Bengal, Odisha (Orissa), Assam and Bangladesh.')
    expect(html).toContain('id="markets"')
    expect(visible.match(/Orissa/g)!.length).toBe(1) // once on the page
    expect(visible.match(/\(Orissa\)/g)!.length).toBe(1)
    expect(visible).toContain('India time (IST)')
    expect(visible).toContain('Bangladesh time is 30 minutes ahead of India time')
    expect(visible).toContain("The booking form takes Indian and Bangladesh mobile numbers. From Bangladesh, you may begin your number with +880 or with 01. If your number is from another country, please write on WhatsApp or by e-mail. Rajat Sir will gladly help you arrange your 1st discussion.")
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]!)
    const svc = ld['@graph'].find((n: any) => n['@type'] === 'Service')
    expect(svc.areaServed.map((a: any) => a.name)).toEqual(['West Bengal', 'Odisha', 'Assam', 'Bangladesh'])
    expect(svc.areaServed[1].alternateName).toBe('Orissa')
    // no Bengali, Odia or Assamese script (U+0980-09FF, U+0B00-0B7F), no office / visit / partner / language claims
    expect(html).not.toMatch(/[ঀ-৿଀-୿]/)
    expect(visible).not.toMatch(/\b(our|an|local) office\b|we visit|partners?\b|past students|in (Bengali|Odia|Assamese)|Bengali|Assamese/i)
    expect(visible).not.toMatch(/bkash|bank transfer|pay (from|in) Bangladesh/i)
    expect(visible).not.toMatch(/\boffice\b/i) // no "office" wording on the page (owner: no office; 14 Dec 2026)
  })
  simple('owner order 1 Dec 2026 (14 Dec: no price on the site): no "free", no wait list, no old programme name, photo untouched', () => {
    const html = read('index.html')
    const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ')
    const meta = html.match(/name="description" content="([^"]*)"/)![1]!
    for (const s of [text, meta, html]) {
      expect(s).not.toMatch(/\bfree\b/i)
      expect(s).not.toMatch(/wait ?list|4 weeks/i)
      expect(s).not.toMatch(/raise funds successfully/i)
      expect(s).not.toMatch(/Book (your|my) 30-minute call/)
    }
    expect(meta).toContain('Focussed work on Start-up Success')
    expect(meta).not.toMatch(/₹|\bfees? (for|is|are|as)\b|refund|\bcharge[sd]?\b/i)
    for (const s of ['Book your 1st discussion', 'Book your discussion.', 'Review your project, deck, and where you are stuck']) expect(text).toContain(s)
    // the owner's photograph: its own proportions (960 x 1148), no filter, no overlay on it, no rounded crop
    const img = html.match(/<img [^>]*rajat-960\.webp[^>]*>/)![0]
    expect(img).toContain('width="960"')
    expect(img).toContain('height="1148"')
    const css = readdirSync('dist/assets').filter((f) => f.endsWith('.css')).map((f) => readFileSync(join('dist/assets', f), 'utf8')).join('\n')
    expect(css).not.toMatch(/\.hero-photo[^{]*\{[^}]*(filter|border-radius|object-fit|position:\s*absolute|clip-path|mask)/)
    expect(css).not.toContain('.namecard')
    expect(html).not.toMatch(/class="[^"]*namecard/)
  })

  test('version.json is published and matches package.json', () => {
    const v = JSON.parse(read('version.json'))
    expect(v.version).toBe(JSON.parse(readFileSync('package.json', 'utf8')).version)
    expect(v.site).toBe('startup.rajatsir.com')
  })

  test('no WhatsApp anywhere, and no bank or UPI account numbers are published', () => {
    const all = ROUTES.map((r) => read(r.file)).join('\n').toLowerCase()
    // Owner order 4 Nov 2026: the one approved wa.me link is allowed (its line follows the site's positioning since v1.4.0: the 1st discussion); anything else with WhatsApp is not.
    const approved = 'https://wa.me/919650397480?text=hi%2c%20i%20am%20interested%20in%20the%201st%20discussion%20with%20rajat%20sir'
    for (const m of all.matchAll(/https:\/\/wa\.me\/[^"'\s<]+/g)) expect(m[0]).toBe(approved)
    // The bank name and the UPI id are built from pieces so that no search of the repository finds them as literals.
    for (const bad of ['api.whatsapp', ['hd', 'fc'].join(''), ['9650397480', 'paytm'].join('@')]) expect(all).not.toContain(bad)
    expect(all.match(/\b\d{14}\b/)?.[0] ?? null).toBeNull() // no 14-digit bank account number
    expect(all.match(/\b[a-z]{4}0[a-z0-9]{6}\b/)?.[0] ?? null).toBeNull() // no bank branch (IFSC) code
  })

  test('no third-party libraries or trackers are referenced', () => {
    const all = ROUTES.map((r) => read(r.file)).join('\n').toLowerCase()
    for (const bad of ['googletagmanager', 'recaptcha', 'bootstrap', 'font-awesome', 'jquery', 'cdn.jsdelivr', 'chiper-react.vercel.app', 'googleapis']) {
      expect(all).not.toContain(bad)
    }
  })

  test('every internal link points at a real page or file', () => {
    const real = new Set(ROUTES.map((r) => r.path))
    for (const r of ROUTES) {
      for (const m of read(r.file).matchAll(/href="(\/[^"#?]*)/g)) {
        const p = m[1]!
        if (p.startsWith('/assets/') || p.startsWith('/icons/') || p.startsWith('/img/') || p === '/manifest.webmanifest' || p === '/favicon.svg' || p === '/logo-mark.svg' || p === '/og.png' || p === '/version.json') continue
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

  // v1.1.3: www and the apex answer 301 to startup.rajatsir.com, so the single site origin is startup.rajatsir.com.
  // Literal strings on purpose: a test that read SITE.origin would follow a wrong value.
  describe('single site origin', () => {
    const ORIGIN = 'https://startup.rajatsir.com'
    const walk = (d: string): string[] =>
      readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]))

    test('SITE.origin is the single origin', () => expect(SITE.origin).toBe(ORIGIN))

    test('canonical, og:url and og:image use it on every page; noindex pages have no canonical', () => {
      for (const r of ROUTES) {
        const html = read(r.file)
        const path = r.path === '/' || r.path === '/404' ? '/' : r.path
        expect(html).toContain(`<meta property="og:url" content="${ORIGIN}${path}">`)
        expect(html).toContain(`content="${ORIGIN}/og.png"`)
        if (r.noindex) expect(html).not.toContain('rel="canonical"')
        else expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${path}">`)
      }
      expect(read('index.html')).toContain(`"url":"${ORIGIN}/"`)
    })

    test('sitemap locs and robots Sitemap line use it', () => {
      const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
      expect(locs.length).toBeGreaterThan(0)
      for (const l of locs) expect(l!.startsWith(ORIGIN + '/')).toBe(true)
      expect(read('robots.txt')).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`)
    })

    test('no built html, txt, xml, json or webmanifest names www.rajatsir.com or the bare apex as a page address', () => {
      const files = walk('dist').filter((f) => /\.(html|txt|xml|json|webmanifest)$/.test(f))
      expect(files.length).toBeGreaterThan(5)
      for (const f of files) {
        expect(readFileSync(f, 'utf8'), f).not.toMatch(/https?:\/\/(www\.)?rajatsir\.com(?![\w.-])/)
      }
    })
  })

  test('sitemap lists indexable pages only; robots points at it', () => {
    const sm = read('sitemap.xml')
    expect(sm).not.toContain('https://startup.rajatsir.com/pricing')
    expect(sm).not.toContain('thank-you')
    expect(read('robots.txt')).toContain('Sitemap: https://startup.rajatsir.com/sitemap.xml')
  })

  test('PWA: manifest with maskable icon, service worker, icons present', () => {
    const m = JSON.parse(read('manifest.webmanifest'))
    expect(m.theme_color).toBe('#0E7C6E')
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

// 14 Dec 2026 (PR 20 audit): the no-office rule must also hold for text that is only in the source (error banners and
// other messages that never appear in the pre-rendered index.html), so the component and page sources are scanned too.
describe('source component text', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : /\.(ts|js)$/.test(n) ? [join(d, n)] : []))
  test('the functions/ office scan covers the real files (it fails if the scan is removed or stops reaching passcode.ts)', () => {
    const files = walk('functions').map((f) => f.replace(/\\/g, '/'))
    expect(files).toContain('functions/_lib/passcode.ts')
    expect(files).toContain('functions/_lib/booking.ts')
    expect(files.length).toBeGreaterThan(15)
  })
  test('public/llms.txt and the built llms.txt name the 18-or-older tick (1.4.6; the tick now exists on the booking form)', () => {
    expect(readFileSync('public/llms.txt', 'utf8')).toContain('I confirm I am 18 or older')
    expect(read('llms.txt')).toContain('I confirm I am 18 or older')
  })
  test('no "office" wording in functions/ (mail, route and error text; the owner e-mail address is allowed)', () => {
    for (const f of walk('functions')) {
      const text = readFileSync(f, 'utf8').replace(/rajatsiroffice@gmail\.com/gi, '').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')
      expect([f, text.match(/\boffice\b/i)?.[0] ?? null]).toEqual([f, null])
    }
  })
  test('footer has no "A product of" line; privacy notice states the 18-or-older confirmation (1.4.6) and the monthly summary push and the rate-limit counters', () => {
    expect(readFileSync('src/components/Layout.tsx', 'utf8')).not.toContain('A product of')
    const p = readFileSync('dist/privacy.html', 'utf8')
    expect(p).toContain('18 or older')
    expect(p).toContain('IT Services central ledger')
    expect(p).toContain('renewed at most once a day')
    expect(p).toContain('keyed hash of your connection address') // 1.4.6 wording
    expect(p).not.toContain('renewed on each visit')
    expect(p).toContain('Rate-limit counters')
  })
  test('no "office" wording in src/components or src/pages (the owner e-mail address is allowed)', () => {
    for (const dir of ['src/components', 'src/pages']) {
      for (const f of readdirSync(dir).filter((n) => n.endsWith('.tsx'))) {
        const text = readFileSync(join(dir, f), 'utf8').replace(/rajatsiroffice@gmail\.com/gi, '')
        expect([dir + '/' + f, text.match(/\boffice\b/i)?.[0] ?? null]).toEqual([dir + '/' + f, null])
      }
    }
  })
  test('the redirect anchors #about, #founders and #contact exist on the one-page home', () => {
    const src = readFileSync('src/pages/HomeSimple.tsx', 'utf8')
    for (const id of ['about', 'founders', 'contact']) expect(src).toContain(`id="${id}"`)
  })
})

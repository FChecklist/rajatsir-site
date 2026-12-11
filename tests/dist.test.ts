// Runs against the real build output: `bun run build` first, then `bun test`.
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { ROUTES } from '../src/routes'
import { LEGACY_HOME, SITE } from '../src/content/site'

// The earlier long home page is hidden behind LEGACY_HOME (v1.1.0). Its content checks run only when it is switched back on.
const legacyTest = LEGACY_HOME ? test : test.skip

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

  legacyTest('home page carries the facts of both original sites', () => {
    const html = read('index.html')
    for (const s of ['Student Success Workshop by Rajat Sir', '150', 'Raise ₹1 Crore in Funding', 'Airtel, Tata, and Ola', 'Faculty-Staff', '₹19,999', '12 practical steps', 'Only 10 seats a month', 'Pay ₹19,999 securely', 'IT Services by Rajat Agarwal']) expect(html).toContain(s)
    expect(html).toContain('rajatsiroffice@gmail.com')
    expect(html).toContain('https://wa.me/919650397480?text=Hi%2C%20I%20am%20interested%20in%20startup%20fund%20raising')
    expect(html).not.toContain('tel:+919650397480')
  })

  legacyTest('the booking form is there with its three consent boxes, and e-mail verification comes first', () => {
    const html = read('index.html')
    for (const id of ['consent_a', 'consent_b', 'consent_c']) expect(html).toContain('id="' + id + '"')
    expect(html).toContain('First, verify your e-mail')
    expect(html).toContain('6-digit code')
  })

  const simple = LEGACY_HOME ? test.skip : test
  simple('one-page home: the owner story in order, one H1, three nav links, calendar island, no agree box', () => {
    const html = read('index.html')
    expect([...html.matchAll(/<h1[ >]/g)].length).toBe(1)
    const order = ['Founders know what they want.', 'WHY?', 'torch does not create the way', '“Focussed work on Start-up Success” is the programme designed exactly for you.', 'You know everything. Everyone gives advice. Still you are struggling.', 'Be a sceptic and do not talk to Rajat Sir.', 'Have faith and talk to Rajat Sir.', 'If you are a founder', 'If you are a student', 'What happens in the 30 minutes', 'Fees: as per project.', 'Book your 1st discussion', 'No payment is taken on this page.']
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

  simple('owner order 1 Dec 2026: a slot that cannot be chosen says For Existing Clients, not Booked', () => {
    const src = readFileSync(new URL('../src/components/CallBooking.tsx', import.meta.url), 'utf8')
    expect(src).toContain("s.state === 'available' ? 'Available' : 'For Existing Clients'")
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
    expect(visible).toContain("The booking form takes Indian and Bangladesh mobile numbers. From Bangladesh, you may begin your number with +880 or with 01. If your number is from another country, please write on WhatsApp or by e-mail. Rajat Sir's office will gladly help you arrange your 1st discussion.")
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]!)
    const svc = ld['@graph'].find((n: any) => n['@type'] === 'Service')
    expect(svc.areaServed.map((a: any) => a.name)).toEqual(['West Bengal', 'Odisha', 'Assam', 'Bangladesh'])
    expect(svc.areaServed[1].alternateName).toBe('Orissa')
    // no Bengali, Odia or Assamese script (U+0980-09FF, U+0B00-0B7F), no office / visit / partner / language claims
    expect(html).not.toMatch(/[ঀ-৿଀-୿]/)
    expect(visible).not.toMatch(/\b(our|an|local) office\b|we visit|partners?\b|past students|in (Bengali|Odia|Assamese)|Bengali|Assamese/i)
    expect(visible).not.toMatch(/bkash|bank transfer|pay (from|in) Bangladesh/i)
  })
  simple('owner order 1 Dec 2026: 1st discussion, ₹1,972, no "free", no wait list, no old programme name, photo untouched', () => {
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
    expect(meta).toContain('₹1,972')
    for (const s of ['Book your 1st discussion', 'Book your discussion.', 'Review your project, deck, and where you are stuck', '1st 30 minutes call - ₹1,972', 'Fees: as per project.', 'No payment is taken on this page.']) expect(text).toContain(s)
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
    expect(v.site).toBe('startupcoach.rajatsir.com')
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

  // v1.1.3: www and the apex answer 301 to startupcoach.rajatsir.com, so the single site origin is startupcoach.rajatsir.com.
  // Literal strings on purpose: a test that read SITE.origin would follow a wrong value.
  describe('single site origin', () => {
    const ORIGIN = 'https://startupcoach.rajatsir.com'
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
    expect(sm).toContain('https://startupcoach.rajatsir.com/pricing')
    expect(sm).not.toContain('thank-you')
    expect(read('robots.txt')).toContain('Sitemap: https://startupcoach.rajatsir.com/sitemap.xml')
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

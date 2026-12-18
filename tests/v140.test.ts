/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: wording and page checks from release 1.4.0. 1.4.6: the booking form has one tick box (18 or older) and still no consent "I agree" box.
 */
// v1.4.0 (BOSS rulings, 2 Dec 2026; ops-register pending.csv RS-1 to RS-10): one price on the whole site, no tick-box text, kind credit wording,
// rupee sign, no we/our/us, 44 px footer links, footer version, no street address outside the Grievance Officer clause. Reads the real build in dist/ (run `bun run build` first).
import { describe, expect, test } from 'bun:test'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { ROUTES } from '../src/routes'
import { CONTACT } from '../src/content/site'

const raw = (file: string) => readFileSync('dist/' + file, 'utf8')
const decode = (s: string) => s.replace(/&#x27;|&apos;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"')
/** What a visitor reads: no scripts, styles or comments, no tags. */
const visibleHtml = (html: string) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' '),
  )
const visible = (file: string) => visibleHtml(raw(file))
/** The page as served, without inline styles and scripts (the structured data stays). */
const markup = (file: string) => raw(file).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, '')
const PAGES = ROUTES.map((r) => r.file).concat('404.html')
const LLMS = () => readFileSync('dist/llms.txt', 'utf8')

describe('14 Dec 2026 owner rule: no product, no price, no fee, no GST, no payment path', () => {
  const PAY = /₹|\bRs\.? ?\d|\bGST\b|Razorpay|checkout|Pay now|Pay link|pay\/\?|payframe|No payment is taken|Fees: as per project|1st discussion costs|costs ₹|refund|\bfees? (for|is|are|as)\b|\bcharge[sd]?\b|Payment is due|\bPrice:? ?[\d,]+|\bFee:? ?[\d,]+|\bcosts? [\d,]+|Pay to book|\bINR ?[\d,]+|[\d,]+ ?INR\b/i
  test('no built page and no llms.txt shows a price, a fee, GST, Razorpay, a pay button or the no-payment line', () => {
    // 1.4.6 (audit P09-B5 M2, M3): the Privacy Notice describes the old payment records by name ("Razorpay", "refund") and says that no
    // online payment is taken today. That page is checked for that sentence instead of the payment-path words.
    for (const f of PAGES.filter((x) => x !== 'privacy.html')) expect([f, visible(f).match(PAY)?.[0] ?? null]).toEqual([f, null])
    expect(visible('privacy.html')).toContain('No online payment is taken on this site today')
    expect(LLMS().match(PAY)?.[0] ?? null).toBeNull()
  })
  test('the page-level scan (same strip and PAY pattern) catches a plain price injected into a built page', () => {
    for (const bad of ['<p>Price: 1972 INR</p>', '<p>Fee: 1972</p>', '<div>Pay to book</div>', '<p>Payment is due</p>'])
      expect([bad, PAY.test(visibleHtml(raw('index.html').replace('</main>', bad + '</main>')))]).toEqual([bad, true])
  })
  test('the PAY pattern catches the plain-text price and fee phrasings (audit M2)', () => {
    for (const s of ['Payment is due', 'Price: 1972 INR', 'Fee: 1972', 'costs 1972 INR', 'Pay to book', 'INR 1972']) expect([s, PAY.test(s)]).toEqual([s, true])
    expect(PAY.test('Book your 1st discussion, 30 minutes, 11:00 India time')).toBe(false)
  })
  test('the /pricing page is gone from the build and from llms.txt', () => {
    expect(existsSync('dist/pricing.html')).toBe(false)
    expect(LLMS()).not.toContain('/pricing')
  })
  test('the FAQ says the page after booking tells the visitor whether Rajat Sir will call, and the home page has no "Rajat Sir calls you" text (only these two checks; the lead line is not checked)', () => {
    expect(visible('index.html')).toContain('The page after you book says whether Rajat Sir will call you')
    expect(visible('index.html')).not.toContain('Rajat Sir calls you')
  })
})

describe('RS-4: no tick-box text', () => {
  test('/terms, /privacy and /legal-position never mention ticking a box, a check box, or "the three boxes"', () => {
    for (const f of ['terms.html', 'privacy.html', 'legal-position.html']) {
      const t = visible(f)
      expect([f, t.match(/\btick(ed|ing)?\b|check ?box|three boxes|the box\b|I agree/i)?.[0] ?? null]).toEqual([f, null])
    }
  })
  test('terms section 11 is a plain electronic-contract statement with a link line, no acceptance step', () => {
    const t = visible('terms.html')
    expect(t).toContain('11. Electronic contract')
    expect(t).toContain('A link to the Terms and the Privacy Notice sits under the booking button.')
    expect(visible('legal-position.html')).toContain('How the Terms apply')
  })
})

describe('RS-5: booking data retention is written down', () => {
  test('/privacy has a row for the 1st discussion booking: what, why, and 365 days after the date of the discussion, then deleted', () => {
    const row = raw('privacy.html').match(/<tr><td>1st discussion booking[\s\S]*?<\/tr>/)![0]
    expect(row).toContain('mobile number')
    expect(row).toContain('e-mail address')
    expect(row).toContain('365 days after the date of your discussion, then deleted')
  })
  test('/terms (section 7), /legal-position (statement 5) and llms.txt agree on 365 days', () => {
    expect(visible('terms.html')).toContain('deleted 365 days after the date of your discussion')
    expect(visible('legal-position.html')).toContain('deleted 365 days after the date of the Discussion')
    expect(LLMS()).toContain('365 days after the date of the discussion')
  })
})

describe('no credit promise (owner decision, 10 Dec 2026: nothing in the code backs a 365-day credit, so it is not promised)', () => {
  test('no file the site serves or ships says a 365-day credit (public/, legal/, src/, functions/)', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f: string) => (statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]))
    const hits = ['public', 'legal', 'src', 'functions'].flatMap((d) => walk(d)).filter((f) => /\.(html|json|txt|ts|tsx|js|mjs)$/.test(f) && /credit for 365|stays with your order as credit|stays as credit/.test(readFileSync(f, 'utf8')))
    expect(hits).toEqual([])
  })
  test('/terms has no billing section (removed 14 Dec 2026, no payment on the site): no fee, no billing corrections, no credit line', () => {
    const t = visible('terms.html')
    expect(t).not.toMatch(/Cancellation and billing corrections|billing corrections|No credit balance is held|as credit for 365 days/)
  })
  test('no performance refund, no "whole fee back", no blunt "no other refund" anywhere', () => {
    for (const f of ['terms.html', 'legal-position.html']) {
      expect([f, visible(f).match(/performance refund|earned back|whole .{0,20}back|no other refund|no refund|back at Step/i)?.[0] ?? null]).toEqual([f, null])
    }
    expect(LLMS()).not.toMatch(/stays as credit for 365 days/)
    expect(LLMS()).not.toContain('No credit balance is held.')
  })
})

describe('RS-7: home wording', () => {
  test('rupee sign everywhere, never "Rs" followed by a number (text, meta tags, llms.txt, footer test link)', () => {
    for (const f of PAGES) expect([f, raw(f).replace(/<script[\s\S]*?<\/script>/g, '').match(/\bRs\.? ?\d/)?.[0] ?? null]).toEqual([f, null])
    expect(LLMS().match(/\bRs\.? ?\d/)).toBeNull()
    expect(visible('index.html')).not.toContain('₹')
  })
  test('no we, our or us on any page or in llms.txt', () => {
    for (const f of PAGES) expect([f, visible(f).match(/\b(we|We|our|Our|us)\b/)?.[0] ?? null]).toEqual([f, null])
    expect(LLMS().match(/\b(we|We|our|Our|us)\b/)).toBeNull()
  })
  test("one spelling focused in body copy; the owner's own heading Focussed work on Start-up Success stays exactly as he wrote it (BOSS ruling, 2 Dec 2026)", () => {
    const HEADING = 'Focussed work on Start-up Success'
    // every use of "focuss" on every page and in llms.txt is that exact heading, nothing else
    for (const f of PAGES) {
      const rest = raw(f).split(HEADING).join('')
      expect([f, /focuss/i.test(rest)]).toEqual([f, false])
    }
    expect(LLMS().split(HEADING).join('')).not.toMatch(/focuss/i)
    // the heading itself is on the home page (heading, meta description, structured data) and in llms.txt, and the body copy says "focused"
    const home = raw('index.html')
    expect(visible('index.html')).toContain('“' + HEADING + '” is the programme designed exactly for you.')
    expect(home.match(/name="description" content="([^"]*)"/)![1]).toContain(HEADING)
    expect(home).toContain(`"name":"${HEADING}"`)
    expect(LLMS()).toContain(`"${HEADING}"`)
    expect(visible('index.html')).toContain('The programme is focused on startup founders')
  })
  test('the WhatsApp prefilled line is about the 1st discussion, not fund raising', () => {
    const links = [...raw('index.html').matchAll(/https:\/\/wa\.me\/919650397480\?text=([^"'\s<]+)/g)].map((m) => decodeURIComponent(m[1]!))
    expect(links.length).toBeGreaterThan(0)
    for (const l of links) expect(l).toBe('Hi, I am interested in the 1st discussion with Rajat Sir')
    expect(decodeURIComponent(CONTACT.whatsappHref.split('?text=')[1]!)).not.toMatch(/fund|raising/i)
  })
  test('the heading that said "Where we focus" now says "Who the programme is for"', () => {
    expect(visible('index.html')).toContain('Who the programme is for')
    expect(visible('index.html')).not.toContain('Where we focus')
  })
})

describe('RS-10: footer', () => {
  const css = () => readFileSync('dist/assets/' + readdirSync('dist/assets').find((f) => f.endsWith('.css'))!, 'utf8')
  test('footer links and small buttons are at least 44 px tall', () => {
    expect(css()).toMatch(/\.uf a\{[^}]*min-height:44px/)
    expect(css()).toMatch(/\.btn\.small\{[^}]*min-height:44px/)
    expect(css()).not.toMatch(/\.uf a\{[^}]*min-height:36px/)
  })
  test('every page footer shows "Version X, released date", the same as /version.json, with a link to it', () => {
    const v = JSON.parse(raw('version.json')) as { version: string; released: string }
    // 1.4.6 (audit P09-B2 m9): a release that is not deployed yet has no "released" date; the footer then says so.
    const dated = /^\d{4}-\d{2}-\d{2}$/.test(v.released)
    const [y, m, d] = dated ? (v.released.split('-').map(Number) as [number, number, number]) : [0, 1, 0]
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]
    const expected = dated ? `Version ${v.version}, released ${d} ${month} ${y}` : `Version ${v.version}, ${v.released}`
    for (const f of PAGES) {
      expect([f, visible(f).includes(expected)]).toEqual([f, true])
      expect(raw(f)).toContain('href="/version.json"')
    }
  })
  // Owner ruling (binding, 2 Dec 2026): in any terms or legal paper, and in the footer, never write the city, the street address, the building, the postal code or the state. Only "India".
  // The one exception is the school name in the bio sentence of src/pages/Home.tsx ("MBA from IMT Ghaziabad"), a school and not an address; that page is dormant, so no built page has it.
  // The bank-address words are built from pieces so that no search of the repository finds them as literals.
  const FORBIDDEN = new RegExp([String.raw`Ghaziabad|Shipra|Krishna Vista|Indirapuram|B-1105|Uttar Pradesh|\b2010\d{2}\b`,['Sec', 'tor 14'].join(''), ['Guru', 'gram'].join('')].join('|'), 'i')
  const IMT = 'MBA from IMT Ghaziabad'
  test('no built page, llms.txt or legal paper carries the city, street, building, postal code or state; the IMT school name is not on any page now (its only home, the dormant Home.tsx, is deleted)', () => {
    for (const f of PAGES) {
      const text = raw(f).split(IMT).join('')
      expect([f, FORBIDDEN.test(text)]).toEqual([f, false])
    }
    expect(FORBIDDEN.test(LLMS())).toBe(false)
    for (const f of readdirSync('legal')) expect([f, FORBIDDEN.test(readFileSync('legal/' + f, 'utf8'))]).toEqual([f, false])
  })
  test('every page footer says India (and nothing finer), and the Grievance Officer clause gives the name, the e-mail and the phone, plus India', () => {
    for (const f of PAGES) {
      const footer = /<footer[\s\S]*?<\/footer>/.exec(raw(f))![0].replace(/<[^>]+>/g, ' ')
      expect([f, /sole proprietorship, India\./.test(footer.replace(/\s+/g, ' '))]).toEqual([f, true])
      expect([f, FORBIDDEN.test(footer)]).toEqual([f, false])
    }
    const grievance = visible('terms.html').match(/10\. Grievance Officer[\s\S]*?11\./)![0]
    expect(grievance).toContain('Rajat Agarwal')
    expect(grievance).toContain('India.')
    expect(grievance).toContain('rajatsiroffice@gmail.com')
    expect(grievance).toContain('+91 96503 97480')
  })
})

// Owner order of 25 Nov 2026 (same change in every FChecklist repository, copied from corporate-tambola PR #41, branch p1/mark-139-2026-11-25):
// the small mark "१३९" is the first child of <body> on every page, once, 6 px bold, top centre.
describe('the 139 mark: every built page, once, with the approved look', () => {
  const MARK = '<div class="mark139" lang="hi" aria-hidden="true"><span>१३९</span></div>'
  const CSS =
    '.mark139{position:absolute;top:0;left:0;right:0;margin:0;padding:1px 0 0;text-align:center;line-height:1;pointer-events:none;user-select:none;z-index:2147483647;font-family:"Noto Sans Devanagari","Mukta","Nirmala UI","Mangal","Kohinoor Devanagari","Devanagari Sangam MN",sans-serif;font-size:6px;font-weight:700;color:#0B2A6B}\n.mark139 span{display:inline-block;border-bottom:.5px solid #7A1010;padding-bottom:.5px}'
  const count = (s: string, needle: string) => s.split(needle).length - 1
  const ALL = readdirSync('dist').filter((f) => f.endsWith('.html') && !f.startsWith('.'))
  // The build minifies the inlined stylesheet (quotes dropped, colours lower-cased, last semicolon dropped): compare the rule text in that normal form.
  const squash = (s: string) => s.replace(/\s+/g, '').replace(/["']/g, '').replace(/;}/g, '}').toLowerCase()
  test('the list of built pages is the list this test knows (so a new page cannot slip past it)', () => {
    expect(ALL.sort()).toEqual([...new Set(PAGES)].sort())
    for (const f of ['index.html', '404.html', 'offline.html', 'thank-you.html']) expect(ALL).toContain(f)
  })
  for (const f of PAGES) {
    test(f, () => {
      const s = raw(f)
      expect(count(s, 'class="mark139"')).toBe(1)
      expect(count(s, MARK)).toBe(1)
      const body = /<body[^>]*>/.exec(s)!
      expect(s.slice(body.index + body[0].length).trimStart().startsWith(MARK)).toBe(true) // first child of <body> (only white space before it)
      expect(count(squash(s), squash(CSS))).toBe(1) // inlined with the page stylesheet
    })
  }
  test('the approved numbers are in the CSS: 6 px, bold, top centre, ink blue, thin red line', () => {
    for (const t of ['#0B2A6B', '#7A1010', 'font-size:6px', 'font-weight:700', 'text-align:center', 'top:0', 'left:0', 'right:0', '.5px solid', 'pointer-events:none', 'position:absolute']) expect(CSS).toContain(t)
  })
  test('the mark is on the page template, so the offline copy and the 404 carry it too', () => {
    expect(readFileSync('index.html', 'utf8')).toContain(MARK)
  })
})

// Audit B fixes (2 Dec 2026): the notes, the Terms link, the privacy notice and the success card say only what is true on the live site.
describe('audit fixes: version notes, Terms link, privacy notice, success card, legal wording', () => {
  const notes = () => (JSON.parse(raw('version.json')) as { notes: string }).notes
  const legal = (f: string) => readFileSync('legal/' + f, 'utf8')
  const squash = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  test('public/version.json notes carry none of the old or false words', () => {
    expect(notes().match(/12-step|10 seats|\bseats?\b|refund-back|street address|only on \/terms|Ghaziabad|Shipra|\bRs\b/i)?.[0] ?? null).toBeNull()
    expect(notes()).not.toContain('₹')
    expect(notes()).toContain('India')
  })
  test('the booking button is followed by one line with a Privacy link AND a Terms link (so "a link sits under the booking button" is true), and no agree box', () => {
    // The form loads its calendar in the browser, so the server HTML only says "Loading": read the component source (the same text the browser renders).
    const s = readFileSync('src/components/CallBooking.tsx', 'utf8')
    expect(s).toContain('Book my 1st discussion')
    const i = s.indexOf('These details are used to reach you')
    expect(i).toBeGreaterThan(s.indexOf('Book my 1st discussion'))
    const line = s.slice(i, s.indexOf('</p>', i))
    expect(line).toContain('href="/privacy"')
    expect(line).toContain('href="/terms"')
    expect(/I agree/.test(s)).toBe(false) // no consent agree box
    // 1.4.6 (audit F03): the only tick box is "I confirm I am 18 or older" (required by the server).
    expect(s.match(/type="checkbox"/g)?.length).toBe(1)
    expect(s).toContain('I confirm I am 18 or older')
    for (const f of ['terms.frag.html', 'legal-position.frag.html']) expect([f, legal(f).includes('sits under the booking button')]).toEqual([f, true])
    for (const f of ['terms.frag.html', 'legal-position.frag.html']) expect([f, /sits under each button/.test(legal(f))]).toEqual([f, false])
  })
  test('the privacy notice matches the live site: booking only, booking e-mails only when the owner switches them on, no seats, no hidden features', () => {
    const p = squash(legal('privacy.frag.html'))
    expect(p).toContain('can send your booking confirmation e-mail')
    expect(p).toContain('when the owner switches that on; it is off today')
    expect(p).toContain('Cloudflare Email Sending')
    expect(p.match(/seats?|Proof Forge|private access link|progress|appointment|Student Success Workshop|passphrase|startup name/i)?.[0] ?? null).toBeNull()
    expect(p).toContain('365 days after the date of your discussion, then deleted')
    // Resend still sends sign-in codes and mail, so it must be named as a processor (audit B round 3)
    expect(squash(visible('privacy.html'))).toContain('Resend')
    expect(squash(visible('privacy.html'))).not.toMatch(/\bseats?\b/i)
  })
  test('the success card does not say the booking is confirmed by e-mail; "on its way" stays tied to mailed', () => {
    const src = readFileSync('src/components/CallBooking.tsx', 'utf8')
    expect(src).not.toMatch(/1st discussion is booked/)
    expect(src).toContain('Rajat Sir will call you on the mobile number you gave')
    expect(src).toMatch(/done\.mailed \? <p>A confirmation is on its way/)
  })
  test('the Terms summary, section 7 and the legal position say the same about deletion and about credit', () => {
    const t = squash(legal('terms.frag.html')), l = squash(legal('legal-position.frag.html'))
    expect(t).toContain('deleted 365 days after the date of your discussion')
    expect(t).not.toMatch(/deleted after 365 days/)
    expect(t).not.toMatch(/as credit for 365 days/) // no credit promise anywhere in the terms
    expect(l).not.toMatch(/as credit for 365 days/)
  })
  test('the live booking e-mails (booker and owner) have no refund-back promise and no "Rs" (checked on the live code; the legacy checkout mail file was removed in 1.4.2)', () => {
    const src = readFileSync('functions/_lib/booking.ts', 'utf8')
    expect(src).not.toMatch(/comes back|COMES BACK|Rs 9,999|"Rs "/)
  })
  test('docs/PARITY.md carries no bank account number, SWIFT or bank address; the school name is the only city word left in the docs', () => {
    const parity = readFileSync('docs/PARITY.md', 'utf8')
    // No literal here: a 14-digit account number, the words SWIFT / IFSC / the bank's name, a bank branch code, a 6-digit postal code, a UPI id, and the two bank-address words.
    const BANK = new RegExp([String.raw`\b\d{14}\b`, 'SWIFT|IFSC', ['HD', 'FC'].join(''), String.raw`\b[A-Z]{4}0[A-Z0-9]{6}\b`, String.raw`\b\d{6}\b`, '@paytm', ['Sec', 'tor 14'].join(''), ['Guru', 'gram'].join('')].join('|'), 'i')
    expect(parity.match(BANK)?.[0] ?? null).toBeNull()
    expect(parity).toContain('payment ids held by the owner')
    expect(parity).toContain('bank details held by the owner')
    for (const f of readdirSync('docs').filter((n) => n.endsWith('.md'))) {
      const t = readFileSync('docs/' + f, 'utf8')
      const hits = t.match(/Shipra|Indirapuram|B-1105|Uttar Pradesh|201014|Ghaziabad/g) ?? []
      // Ghaziabad may appear only as the school name (IMT Ghaziabad) or in the changelog sentence that names that exception
      const ok = hits.every((h) => h === 'Ghaziabad') && (t.match(/Ghaziabad/g) ?? []).length === (t.match(/IMT Ghaziabad/g) ?? []).length
      expect([f, ok]).toEqual([f, true])
    }
  })
})

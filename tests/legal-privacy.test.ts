/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the Privacy Notice and Terms must describe every field the booking and enquiry forms store (audit P09-A4 F-A4-04, P09-B4 M-1).
 * The field list is read from the real INSERT and UPDATE statements, so a new stored field fails this test until the notice names it.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const read = (f: string) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const columnsOf = (src: string, re: RegExp) => (re.exec(src)?.[1] ?? '').split(',').map((c) => c.trim()).filter(Boolean)

// What the notice must say for each stored column (plain words, as the notice writes them).
const BOOKING_PHRASE: Record<string, string> = {
  id: 'your booking number',
  slot_date: 'the day and time you picked',
  slot_time: 'the day and time you picked',
  name: 'your name',
  mobile: 'mobile number',
  email: 'e-mail address',
  purpose: 'project line',
  ip_hash: 'connection address',
  created_at: 'the time the server received your request',
  adult_confirmed_at: '18 or older',
}
const ENQUIRY_PHRASE: Record<string, string> = {
  id: 'your enquiry number',
  kind: 'the kind of request',
  name: 'name',
  email: 'verified e-mail address',
  phone: 'phone',
  institute: 'institute',
  role: 'role',
  message: 'message',
  preferred_date: 'optional date',
  preferred_slot: 'time',
  mode: 'mode of meeting',
  consent_at: 'consent time',
  ip_hash: 'connection address',
  created_at: 'the time the request was received',
  email_status: 'whether the confirmation e-mail was sent',
  adult_confirmed_at: '18 or older',
}

describe('1.4.6 F-A4-04 / B4 M-1: the Privacy Notice names every stored field', () => {
  const notice = read('legal/privacy.frag.html').toLowerCase()
  const dbSrc = read('functions/_lib/db.ts')
  const bookingSrc = read('functions/_lib/booking.ts')
  const bookingCols = columnsOf(bookingSrc, /INSERT INTO call_bookings \(([^)]+)\)/)
  const enquiryCols = [...columnsOf(dbSrc, /INSERT INTO enquiries \(([^)]+)\)/), ...columnsOf(dbSrc, /UPDATE enquiries SET (\w+)/)]

  test('the booking insert stores only columns the notice describes', () => {
    expect(bookingCols.length).toBeGreaterThan(5)
    for (const c of bookingCols) {
      expect([c, !!BOOKING_PHRASE[c]]).toEqual([c, true])
      expect([c, notice.includes(BOOKING_PHRASE[c]!.toLowerCase())]).toEqual([c, true])
    }
  })
  test('the enquiry insert and status update store only columns the notice describes', () => {
    expect(enquiryCols.length).toBeGreaterThan(5)
    for (const c of enquiryCols) {
      expect([c, !!ENQUIRY_PHRASE[c]]).toEqual([c, true])
      expect([c, notice.includes(ENQUIRY_PHRASE[c]!.toLowerCase())]).toEqual([c, true])
    }
  })
  test('the notice states the 18-or-older confirmation and its time, and the Terms require it before booking', () => {
    expect(notice).toContain('confirmation that you are 18 or older')
    expect(notice).toContain('the time the server received the request that carried your confirmation')
    expect(notice).toContain('kept and deleted with that booking or enquiry')
    const terms = read('legal/terms.frag.html')
    expect(terms).toContain('This service is for adults')
    expect(terms).toContain('you must confirm that you are 18 or older')
  })
})

describe('1.4.6 A4 minors: the home steps and llms.txt name the e-mail check and the tick', () => {
  test('the home page "Book" steps include the verification and the 18-or-older tick', () => {
    const home = read('src/pages/HomeSimple.tsx')
    expect(home).toContain('Verify your e-mail with the 6-digit code or the sign-in link.')
    expect(home).toContain('I confirm I am 18 or older')
  })
  test('llms.txt says the e-mail check and the tick come before the request is sent', () => {
    const llms = read('public/llms.txt')
    expect(llms).toContain('verifies the e-mail address')
    expect(llms).toContain('I confirm I am 18 or older')
  })
})

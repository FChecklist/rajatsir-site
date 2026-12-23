// Project: RAJATSIR (rajatsir-site) | Version: 1.5.0 | Change ID: OD-12 (UX review, owner option A) | Date: 2026-12-23
// OD-12 (owner rule S1, R2): "What is your project about?" is a topic dropdown plus an optional note, not a typed line.
// The role stays unticked (no default). The stored booking keeps its shape: one `purpose` text of at most 200 characters.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { BOOKING_TOPICS, PURPOSE_MAX, joinPurpose, noteMax } from '../src/shared/topics'
import { addDays, normaliseBooking, validateBooking } from '../src/shared/booking'
import { handleBooking } from '../functions/_lib/booking'
import { mintSession, COOKIE } from '../functions/_lib/session'
import { makeEnv } from './d1-shim'

const NOW = new Date('2026-11-28T10:00:00Z')
const T = '2026-11-28'
const src = () => readFileSync('src/components/CallBooking.tsx', 'utf8')
const home = () => readFileSync('src/pages/HomeSimple.tsx', 'utf8')

describe('OD-12 topic list', () => {
  test('the topics come from the site\'s own words (project, deck, where you are stuck), none is empty or repeated', () => {
    expect([...BOOKING_TOPICS]).toEqual(['Project review', 'Deck review', 'Where you are stuck', 'Project, deck and where you are stuck'])
    expect(new Set(BOOKING_TOPICS).size).toBe(BOOKING_TOPICS.length)
    // The home page names the same three things the 1st discussion covers, so no topic is invented.
    const h = home()
    for (const w of ['<b>Your project.</b>', '<b>Your deck.</b>', '<b>Where you are stuck.</b>', 'Review your project, deck, and where you are stuck.']) expect([w, h.includes(w)]).toEqual([w, true])
    // No "I / my" wording in a topic (owner wording rule).
    expect(BOOKING_TOPICS.some((t) => /\b(I|my|me)\b/i.test(t))).toBe(false)
  })
})

describe('OD-12 topic and note become the one stored project line', () => {
  test('topic and note: "Topic: note"; topic only; note only (the old typed line); neither: empty', () => {
    expect(joinPurpose('Deck review', 'Seed round deck, 12 slides')).toBe('Deck review: Seed round deck, 12 slides')
    expect(joinPurpose('Where you are stuck', '')).toBe('Where you are stuck')
    expect(joinPurpose('', 'Seed round for a farm-tech app')).toBe('Seed round for a farm-tech app')
    expect(joinPurpose('', '   ')).toBe('')
  })
  test('a topic that is not in the list is ignored; spaces and control characters in the note are tidied', () => {
    expect(joinPurpose('Buy my product', 'hello')).toBe('hello')
    expect(joinPurpose('Project review', '  two\n\tlines  ')).toBe('Project review: two lines')
  })
  test('topic plus a note of the allowed length never passes 200 characters, so nothing is cut off', () => {
    for (const t of BOOKING_TOPICS) {
      const note = 'x'.repeat(noteMax(t))
      const p = joinPurpose(t, note)
      expect(p.length).toBe(PURPOSE_MAX)
      expect(p.endsWith(note)).toBe(true)
    }
    expect(noteMax('')).toBe(200) // no topic: the note keeps the old 200-character limit
  })
  test('the joined line passes the same booking checks as before (the shape of the request is unchanged)', () => {
    const raw = { date: addDays(T, 40), slot: '11:00', name: 'Asha Verma', mobile: '98765 43210', email: 'asha@startup.test', purpose: joinPurpose('Deck review', 'farm-tech app') }
    const v = normaliseBooking(raw)
    expect(v.purpose).toBe('Deck review: farm-tech app')
    expect(validateBooking(v, NOW)).toEqual({})
    expect(Object.keys(v).sort()).toEqual(['date', 'email', 'mobile', 'name', 'purpose', 'slot'])
  })
  test('the server stores the joined line in the same purpose column, unchanged (older rows with a typed line still read the same)', async () => {
    const { env, sqlite } = makeEnv()
    const email = 'asha@startup.test'
    const cookie = `${COOKIE}=${await mintSession('test-auth', email, Date.now())}`
    const body = { date: addDays(T, 40), slot: '11:00', name: 'Asha Verma', mobile: '98765 43210', email, purpose: joinPurpose('Project review', 'farm-tech app') }
    const r = await handleBooking(
      new Request('https://startup.rajatsir.test/api/booking', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '203.0.113.7', cookie },
        body: JSON.stringify(body),
      }),
      env,
      NOW,
    )
    expect(r.status).toBe(200)
    const rows = sqlite.query('SELECT purpose FROM call_bookings').all() as { purpose: string }[]
    expect(rows.map((x) => x.purpose)).toEqual(['Project review: farm-tech app'])
  })
})

describe('OD-12 booking form (component source: the form is drawn in the browser, so the server HTML only says "Loading")', () => {
  test('the project line is a dropdown of the topics with an empty first choice, plus an optional note; no typed project box', () => {
    const s = src()
    expect(s).toContain('<select id="cb-topic" name="topic" value={topic}')
    expect(s).toContain('{BOOKING_TOPICS.map((t) => (')
    expect(s).toContain('<option value="">Choose a topic</option>')
    expect(s).toContain("const [topic, setTopic] = useState('')") // no topic is chosen for the visitor
    expect(s).toContain('<input id="cb-note" name="note" type="text" maxLength={noteMax(topic)} />')
    expect(s).toContain("raw.purpose = joinPurpose(String(raw.topic ?? ''), String(raw.note ?? ''))")
    // The old typed project box is gone.
    expect(s).not.toContain("fp('purpose', 'cb-purpose')")
    expect(s).not.toContain('>What is your project about? (optional)</label>')
    // Both stay optional, and there is still no agree box.
    expect(s).toMatch(/What is your 1st discussion about\? \(optional\)/)
    expect(s).toMatch(/A short note about your project \(optional\)/)
    expect(/type="checkbox"|I agree/.test(s)).toBe(false)
  })
  test('the role stays unticked: no role radio is checked by default (a wrong default is worse than none)', () => {
    const e = readFileSync('src/components/EnquiryForm.tsx', 'utf8')
    expect(e).toContain('<input type="radio" name="role" value={r} />')
    expect(/name="role"[^>]*(defaultChecked|checked)/.test(e)).toBe(false)
    // The booking form has no role question at all, so nothing is ticked for the visitor there either.
    expect(src()).not.toContain('name="role"')
  })
})

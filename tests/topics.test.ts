// Project: RAJATSIR (rajatsir-site) | Version: 1.5.0 | Change ID: OD-12 (UX review, owner option A) | Date: 2026-12-23
// OD-12 (owner rule S1, R2): "What is your project about?" is a topic dropdown plus an optional note, not a typed line.
// The role stays unticked (no default). The stored booking keeps its shape: one `purpose` text of at most 200 characters.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { BOOKING_TOPICS, PURPOSE_MAX, TOPIC_SOURCE_WORDS, joinPurpose, noteMax, noteOver } from '../src/shared/topics'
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
    // The home page still names each of the three things the 1st discussion covers (read from the topics file, not a pinned sentence,
    // so a rewording of the page keeps this test true as long as the page still names them).
    const h = home().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase()
    for (const w of TOPIC_SOURCE_WORDS) expect([w, h.includes(w)]).toEqual([w, true])
    // Each topic is made only of those words plus "review" and "and": no topic is invented.
    for (const t of BOOKING_TOPICS) {
      let rest = t.toLowerCase()
      const used = TOPIC_SOURCE_WORDS.filter((w) => rest.includes(w))
      for (const w of used) rest = rest.replace(w, ' ')
      expect([t, used.length > 0, rest.replace(/\b(review|and)\b|,/g, ' ').trim()]).toEqual([t, true, ''])
    }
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
  test('topic plus a note within its limit never passes 200 characters, and the whole note is kept', () => {
    for (const t of BOOKING_TOPICS) {
      const note = 'x'.repeat(noteMax(t))
      const p = joinPurpose(t, note)
      expect(p.length).toBe(PURPOSE_MAX)
      expect(p.endsWith(note)).toBe(true)
    }
    expect(noteMax('')).toBe(200) // no topic: the note keeps the old 200-character limit
  })
  test('note typed first (200 characters), topic picked second: the note is reported as too long, so the form holds it instead of cutting it', () => {
    const note = 'n'.repeat(200) // allowed while no topic is picked
    expect(noteOver('', note)).toBe(0)
    for (const t of BOOKING_TOPICS) {
      // After the topic is picked the note is over by exactly the topic's length plus ": ".
      expect([t, noteOver(t, note)]).toEqual([t, t.length + 2])
      // Shortening the note by that much makes it fit, and then the whole note is kept in the stored line.
      const fits = note.slice(0, note.length - noteOver(t, note))
      expect(noteOver(t, fits)).toBe(0)
      expect(joinPurpose(t, fits)).toBe(`${t}: ${fits}`)
      expect(joinPurpose(t, fits).length).toBe(PURPOSE_MAX)
    }
    expect(noteOver('Project, deck and where you are stuck', note)).toBe(39) // the longest topic: 39 over
    expect(noteOver('Deck review', '  short note  ')).toBe(0)
  })
  test('the form holds an over-long note: message under the box, the button is off, and the send stops before joining', () => {
    const s = src()
    expect(s).toContain("const { date, topic, note } = draft")
    expect(s).toContain('const over = noteOver(topic, note)')
    expect(s).toContain('value={note}')
    expect(s).toContain('onChange={(e) => set({ note: e.target.value })}')
    expect(s).toContain('Please remove {over} {over === 1 ? \'character\' : \'characters\'} before booking.')
    expect(s).toContain('disabled={sending || !open || !verified || over > 0}')
    // The check runs before the line is joined, so joinPurpose never has to cut a note on a real send.
    const hold = s.indexOf("if (noteOver(String(raw.topic ?? ''), String(raw.note ?? '')) > 0)")
    const join = s.indexOf("raw.purpose = joinPurpose(String(raw.topic ?? ''), String(raw.note ?? ''))")
    expect(hold).toBeGreaterThan(0)
    expect(join).toBeGreaterThan(hold)
    expect(s.slice(hold, join)).toContain('return')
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
    expect(s).toContain("const EMPTY_DRAFT: Draft = { date: '', name: '', mobile: '', email: '', topic: '', note: '' }") // no topic is chosen for the visitor
    expect(s).toMatch(/id="cb-note"\s+name="note"\s+type="text"\s+maxLength=\{noteMax\(topic\)\}/)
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

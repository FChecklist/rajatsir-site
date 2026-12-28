// Rules for the 1st discussion (30-minute call) booking. Pure functions only (no clock, no database), so the browser,
// the Cloudflare Function and the tests all use the very same code. Dates are Indian Standard Time (Asia/Kolkata).

export const FIRST_OFFSET_DAYS = 31 // the wait list is 4 weeks: the first bookable date is today + 31 (India)
export const WINDOW_DAYS = 31 // 31 dates: today+31 through today+61
export const IST_OFFSET_MIN = 330 // UTC+05:30, no daylight saving
export const OPEN_SLOT = '11:00' // the only slot a visitor can pick

export interface SlotDef {
  key: string
  label: string
}
/** Exactly four slots on every day; only the first is ever open. */
export const SLOTS: readonly SlotDef[] = [
  { key: '11:00', label: '11:00 to 11:30 AM' },
  { key: '11:30', label: '11:30 AM to 12:00 noon' },
  { key: '14:00', label: '2:00 to 2:30 PM' },
  { key: '14:30', label: '2:30 to 3:00 PM' },
]

export type SlotState = 'available' | 'booked'
export interface DaySlot extends SlotDef {
  state: SlotState
}

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`

/** Today's date in India (YYYY-MM-DD) for any instant. Right after 18:30 UTC it is already "tomorrow" in India. */
export function istToday(now: Date): string {
  return ymd(new Date(now.getTime() + IST_OFFSET_MIN * 60_000))
}

/** Minutes since midnight in India for any instant. */
export function istMinutes(now: Date): number {
  const d = new Date(now.getTime() + IST_OFFSET_MIN * 60_000)
  return d.getUTCHours() * 60 + d.getUTCMinutes()
}

/** Adds whole days to a YYYY-MM-DD date (pure calendar maths, no time zone involved). */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return ymd(new Date(Date.UTC(y, m - 1, d + n)))
}

/** The 31 dates a visitor may choose from: today+31 through today+61 in India. Rolls forward by one every Indian midnight. */
export function windowDates(now: Date): string[] {
  const first = addDays(istToday(now), FIRST_OFFSET_DAYS)
  return Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(first, i))
}

export function isRealDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number) as [number, number, number]
  const t = new Date(Date.UTC(y, m - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d
}

export function inWindow(date: unknown, now: Date): boolean {
  return isRealDate(date) && windowDates(now).includes(date)
}

/** The four slots of one day with their state. `bookedKeys` are the slots already taken in the database. */
export function slotsForDay(_date: string, bookedKeys: readonly string[]): DaySlot[] {
  return SLOTS.map((s) => ({
    ...s,
    state:
      s.key === OPEN_SLOT && !bookedKeys.includes(s.key) ? 'available' : 'booked',
  }))
}

export interface BookingInput {
  date: string
  slot: string
  name: string
  mobile: string
  email: string
  purpose: string
}
export type BookingErrors = Partial<Record<keyof BookingInput, string>>

const clean = (v: unknown, max: number) =>
  (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)

/**
 * Project RAJATSIR, version 1.7.5, change CHG-RAJATSIR-20261228-MOBILE (28 Dec 2026). Used by both the browser form and the server.
 * A mobile number from any country (owner order 28 Dec 2026: the product can be used by anyone in the world).
 * Allowed: an optional + (or 00) and country code, 8 to 15 digits; spaces, dashes, dots and brackets are ignored.
 * The usual Indian entry still works as before and is stored as the bare 10 digits (10 digits starting 6 to 9, with an
 * optional +91 / 91 / 0 in front). A number written with +91 must be such a mobile. Every other number is stored as typed,
 * without the punctuation, keeping the + when one was given. Returns '' when the number is not acceptable.
 */
export function normaliseMobile(raw: string): string {
  let d = raw.trim().replace(/[\s().-]/g, '')
  if (d.startsWith('00')) d = `+${d.slice(2)}`
  const plus = d.startsWith('+')
  if (plus) d = d.slice(1)
  if (!/^\d{8,15}$/.test(d) || (plus && d.startsWith('0'))) return ''
  // Kept from 1.7.3: 880 and a number is stored with its +, and a 0 written after 880 is dropped so it can be dialled.
  const trunk = /^8800?(1[3-9]\d{8})$/.exec(d)
  if (trunk) return `+880${trunk[1]}`
  const home = (plus ? /^91([6-9]\d{9})$/ : /^(?:91|0)?([6-9]\d{9})$/).exec(d)
  if (home) return home[1]!
  if (plus && d.startsWith('91')) return ''
  return plus ? `+${d}` : d
}

export function normaliseBooking(raw: Record<string, unknown>): BookingInput {
  return {
    date: clean(raw.date, 10),
    slot: clean(raw.slot, 5),
    name: clean(raw.name, 100),
    mobile: clean(raw.mobile, 30),
    email: clean(raw.email, 150).toLowerCase(),
    purpose: clean(raw.purpose, 200),
  }
}

// No spaces, commas, semicolons, angle brackets, quotes, brackets or backslashes: one plain address, never a list and never a "Name <a@b>" form.
const EMAIL = /^[^\s@,;<>()[\]"'\\]+@[^\s@,;<>()[\]"'\\]+\.[^\s@,;<>()[\]"'\\]{2,}$/

export function validateBooking(v: BookingInput, now: Date): BookingErrors {
  const e: BookingErrors = {}
  if (!inWindow(v.date, now)) e.date = 'Please pick a date from the calendar.'
  if (v.slot !== OPEN_SLOT) e.slot = 'Only the 11:00 to 11:30 AM slot can be booked.'
  if (v.name.length < 2) e.name = 'Please enter your name.'
  if (!normaliseMobile(v.mobile)) e.mobile = 'Please enter a mobile number, 8 to 15 digits. You can start with + and your country code.'
  if (!EMAIL.test(v.email)) e.email = 'Please enter a valid e-mail address.'
  return e
}

/** "Sat, 28 Nov 2026" for a YYYY-MM-DD date. */
export function prettyDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

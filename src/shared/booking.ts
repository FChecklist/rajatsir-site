/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: rules for the 1st discussion (30-minute call) booking. Pure functions only (no clock, no database), so the browser,
 * the Cloudflare Function and the tests all use the very same code. Dates are Indian Standard Time (Asia/Kolkata).
 * 1.4.6 (audit P09-A1, F03): the visitor must tick "I confirm I am 18 or older"; the booking is refused without it.
 */

export const FIRST_OFFSET_DAYS = 31 // the wait list is 4 weeks: the first bookable date is today + 31 (India)
export const WINDOW_DAYS = 31 // 31 dates: today+31 through today+61
export const IST_OFFSET_MIN = 330 // UTC+05:30, no daylight saving
export const OPEN_SLOT = '11:00' // the only slot a visitor can pick
/** The release this code belongs to. The server sends it with every answer; a page with another version asks the visitor to reload. Keep equal to package.json. */
export const APP_VERSION = '1.4.6'
/** Text shown when the server runs a different release from this page (the page is out of date). */
export const RELOAD_NOTICE = 'A newer version of this booking page is available. Please reload the page before you book.'
/** The message for a page that is out of date and did not tick the 18-or-older box (the answer shows it under the day and time). */
export const OLD_PAGE_HINT = 'Please reload this page, then tick "I confirm I am 18 or older" and press the button again.'
/**
 * Compares two dotted release numbers (for example 1.4.10 and 1.4.9): returns 1 when a is greater, -1 when a is smaller, 0 when equal.
 * Anything that is not a number like that compares as 0 (equal), so no notice is shown for it.
 */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  if (![...pa, ...pb].every((n) => Number.isInteger(n) && n >= 0) || pa.length !== 3 || pb.length !== 3) return 0
  for (let i = 0; i < 3; i++) if (pa[i]! !== pb[i]!) return pa[i]! > pb[i]! ? 1 : -1
  return 0
}

/**
 * Returns the reload text only when the SERVER runs a newer release than this page. An older server (for example after a rollback to 1.4.5)
 * shows nothing, because this page is then the newer one (audit P09-B5 M5).
 */
export function newerVersionNotice(serverVersion: unknown): string {
  return typeof serverVersion === 'string' && compareVersions(serverVersion, APP_VERSION) > 0 ? RELOAD_NOTICE : ''
}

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
  /** The visitor ticked "I confirm I am 18 or older". Required: the Terms say the service is for adults. */
  adult: boolean
}
export type BookingErrors = Partial<Record<keyof BookingInput, string>>

const clean = (v: unknown, max: number) =>
  (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)

/**
 * Indian mobile: 10 digits starting 6 to 9, with optional +91 / 91 / 0 in front. Returns the bare 10 digits.
 * Bangladesh mobile: 1, then 3 to 9, then 8 digits, written with +880 / 880 / 0 in front. Returns +880 and those 10 digits,
 * so the two countries can be told apart in the stored row. Anything else returns ''.
 */
export function normaliseMobile(raw: string): string {
  let d = raw.replace(/[\s()+-]/g, '')
  const bd = /^(?:880|0)(1[3-9]\d{8})$/.exec(d)
  if (bd) return `+880${bd[1]}`
  if (/^\d{12}$/.test(d) && d.startsWith('91')) d = d.slice(2)
  else if (/^\d{11}$/.test(d) && d.startsWith('0')) d = d.slice(1)
  return /^[6-9]\d{9}$/.test(d) ? d : ''
}

export function normaliseBooking(raw: Record<string, unknown>): BookingInput {
  return {
    date: clean(raw.date, 10),
    slot: clean(raw.slot, 5),
    name: clean(raw.name, 100),
    mobile: clean(raw.mobile, 20),
    email: clean(raw.email, 150).toLowerCase(),
    purpose: clean(raw.purpose, 200),
    // A tick box sends "on" (or true from the JSON body). Anything else means it was not ticked.
    adult: raw.adult === true || raw.adult === 'true' || raw.adult === 'on',
  }
}

// No spaces, commas, semicolons, angle brackets, quotes, brackets or backslashes: one plain address, never a list and never a "Name <a@b>" form.
const EMAIL = /^[^\s@,;<>()[\]"'\\]+@[^\s@,;<>()[\]"'\\]+\.[^\s@,;<>()[\]"'\\]{2,}$/

export function validateBooking(v: BookingInput, now: Date): BookingErrors {
  const e: BookingErrors = {}
  if (!inWindow(v.date, now)) e.date = 'Please pick a date from the calendar.'
  if (v.slot !== OPEN_SLOT) e.slot = 'Only the 11:00 to 11:30 AM slot can be booked.'
  if (v.name.length < 2) e.name = 'Please enter your name.'
  if (!normaliseMobile(v.mobile)) e.mobile = 'Please enter an Indian 10-digit mobile number, or a Bangladesh one (+880 or 01).'
  if (!EMAIL.test(v.email)) e.email = 'Please enter a valid e-mail address.'
  // Plain-English check: the Terms say adults only, so the visitor must confirm it before the request is sent.
  if (!v.adult) e.adult = 'Please tick the box to confirm you are 18 or older.'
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

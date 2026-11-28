// Rules for the free 30-minute call booking. Pure functions only (no clock, no database), so the browser,
// the Cloudflare Function and the tests all use the very same code. Dates are Indian Standard Time (Asia/Kolkata).

export const WINDOW_DAYS = 32 // today + the next 31 days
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

/** The 32 dates a visitor may choose from: today in India, then the next 31 days. */
export function windowDates(now: Date): string[] {
  const t = istToday(now)
  return Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(t, i))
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

/** Today's 11:00 slot closes once it is 11:00 in India (a call cannot be booked for a time already begun). */
export function isOpenSlotPassed(date: string, now: Date): boolean {
  return date === istToday(now) && istMinutes(now) >= 11 * 60
}

/** The four slots of one day with their state. `bookedKeys` are the slots already taken in the database. */
export function slotsForDay(date: string, bookedKeys: readonly string[], now: Date): DaySlot[] {
  return SLOTS.map((s) => ({
    ...s,
    state:
      s.key === OPEN_SLOT && !bookedKeys.includes(s.key) && !isOpenSlotPassed(date, now) ? 'available' : 'booked',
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

/** Indian mobile: 10 digits starting 6 to 9, with optional +91 / 91 / 0 in front. Returns the bare 10 digits or ''. */
export function normaliseMobile(raw: string): string {
  let d = raw.replace(/[\s()+-]/g, '')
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
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateBooking(v: BookingInput, now: Date): BookingErrors {
  const e: BookingErrors = {}
  if (!inWindow(v.date, now)) e.date = 'Please pick a date from the calendar.'
  if (v.slot !== OPEN_SLOT) e.slot = 'Only the 11:00 to 11:30 AM slot can be booked.'
  else if (inWindow(v.date, now) && isOpenSlotPassed(v.date, now)) e.slot = 'That slot has already begun today. Please pick another day.'
  if (v.name.length < 2) e.name = 'Please enter your name.'
  if (!normaliseMobile(v.mobile)) e.mobile = 'Please enter a 10-digit mobile number.'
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

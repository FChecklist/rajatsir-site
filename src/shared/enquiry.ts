// Shared by the browser form and the Pages Function so both apply the same rules.
export type EnquiryKind = 'contact' | 'appointment'
export const ROLES = ['Faculty-Staff', 'Student'] as const
export const SLOTS = ['morning', 'afternoon', 'evening'] as const
export const MODES = ['On campus', 'Online'] as const

export interface EnquiryInput {
  kind: EnquiryKind
  name: string
  email: string
  phone: string
  institute: string
  role: string
  message: string
  preferredDate: string
  preferredSlot: string
  mode: string
  consent: boolean
}

export type FieldErrors = Partial<Record<keyof EnquiryInput, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g

export function clean(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(CONTROL, '').trim().slice(0, max) : ''
}

/** For one-line fields: tabs and line breaks become a space, so a name or institute cannot add lines to the owner's plain-text alert. */
const line = (v: unknown, max: number) => clean(typeof v === 'string' ? v.replace(/[\t\r\n\u007f\u0085\u2028\u2029]+/g, ' ') : v, max)

export function normalise(raw: Record<string, unknown>): EnquiryInput {
  return {
    kind: raw.kind === 'appointment' ? 'appointment' : 'contact',
    name: line(raw.name, 100),
    email: line(raw.email, 150).toLowerCase(),
    phone: line(raw.phone, 30),
    institute: line(raw.institute, 150),
    role: line(raw.role, 20),
    message: clean(raw.message, 2000),
    preferredDate: clean(raw.preferredDate, 10),
    preferredSlot: clean(raw.preferredSlot, 12),
    mode: clean(raw.mode, 12),
    consent: raw.consent === true || raw.consent === 'true' || raw.consent === 'on',
  }
}

/** `today` is injectable so tests are deterministic. */
export function validateEnquiry(v: EnquiryInput, today: Date = new Date()): FieldErrors {
  const e: FieldErrors = {}
  if (v.name.length < 2) e.name = 'Please enter your name.'
  if (!EMAIL.test(v.email)) e.email = 'Please enter a valid e-mail address.'
  const digits = v.phone.replace(/^\s*\+/, '').replace(/[\s().-]/g, '')
  if (!/^\d{8,15}$/.test(digits)) e.phone = 'Please enter a mobile number, 8 to 15 digits. You can start with + and your country code.'
  if (v.role && !(ROLES as readonly string[]).includes(v.role)) e.role = 'Please choose Faculty-Staff or Student.'
  if (v.kind === 'appointment') {
    if (v.institute.length < 2) e.institute = 'Please enter your institute name.'
    if (v.preferredDate) {
      const d = new Date(v.preferredDate + 'T00:00:00Z')
      const t = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
      if (!DATE.test(v.preferredDate) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v.preferredDate) e.preferredDate = 'Please pick a valid date.'
      else if (d.getTime() < t) e.preferredDate = 'Please pick a date that is today or later.'
    }
    if (v.preferredSlot && !(SLOTS as readonly string[]).includes(v.preferredSlot)) e.preferredSlot = 'Please choose a time of day.'
    if (v.mode && !(MODES as readonly string[]).includes(v.mode)) e.mode = 'Please choose On campus or Online.'
  } else if (v.message.length < 3 && v.institute.length < 2) {
    e.message = 'Please write a short message or give your institute name.'
  }
  if (!v.consent) e.consent = 'Please tick the box to continue.'
  return e
}

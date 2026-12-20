/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: shared enquiry rules. 1.4.6 adds: the 18-or-older tick is required (audit F03).
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { APP_VERSION, normalise, validateEnquiry } from '../src/shared/enquiry'

const base = { kind: 'contact', name: 'Asha', email: 'a@b.co', phone: '9876543210', institute: 'IIT', message: 'hello there', consent: true, adult: true }
const errs = (o: Record<string, unknown>) => validateEnquiry(normalise({ ...base, ...o }), new Date('2026-10-23T00:00:00Z'))

describe('shared enquiry validation (runs in the browser and in the Function)', () => {
  test('accepts a good enquiry', () => expect(errs({})).toEqual({}))
  test('rejects bad e-mail addresses', () => {
    for (const e of ['', 'a', 'a@b', 'a b@c.com', '@c.com']) expect(errs({ email: e }).email).toBeDefined()
  })
  test('phone: accepts +91 formats, rejects short or lettered', () => {
    expect(errs({ phone: '+91 98765 43210' }).phone).toBeUndefined()
    expect(errs({ phone: '12345' }).phone).toBeDefined()
    expect(errs({ phone: 'call me' }).phone).toBeDefined()
  })
  test('role must be one of the two original radio values', () => {
    expect(errs({ role: 'Student' }).role).toBeUndefined()
    expect(errs({ role: 'Hacker' }).role).toBeDefined()
  })
  test('control characters are stripped and long input truncated', () => {
    const v = normalise({ ...base, name: 'A\u0000sha', message: 'x'.repeat(5000) })
    expect(v.name).toBe('Asha')
    expect(v.message.length).toBe(2000)
  })
  test('appointment requires an institute; today is allowed, yesterday is not', () => {
    expect(errs({ kind: 'appointment', institute: '' }).institute).toBeDefined()
    expect(errs({ kind: 'appointment', preferredDate: '2026-10-23' }).preferredDate).toBeUndefined()
    expect(errs({ kind: 'appointment', preferredDate: '2026-10-22' }).preferredDate).toBeDefined()
    expect(errs({ kind: 'appointment', preferredDate: '2026-02-31' }).preferredDate).toBeDefined()
  })
})

describe('1.4.6 F03: enquiry needs the 18-or-older tick', () => {
  test('without the tick the form is refused with a plain message', () => {
    expect(errs({ adult: false }).adult).toBe('Please tick the box to confirm you are 18 or older.')
    expect(errs({})).toEqual({})
  })
  test('the tick box value "on" counts as ticked', () => {
    expect(normalise({ ...base, adult: 'on' }).adult).toBe(true)
  })
})

describe('1.4.6: the enquiry release number matches package.json', () => {
  test('APP_VERSION equals package.json version', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
    expect(APP_VERSION).toBe(pkg.version)
  })
})


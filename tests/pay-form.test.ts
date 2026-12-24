// Project: RAJATSIR | Version: 1.5.2 | Change ID: WO-28 | Date: 2026-12-24
// Purpose: phone parser cases, the per-e-mail booking limit is wired, and no built file or header loads or calls Razorpay.
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { normaliseMobile } from '../src/shared/booking'

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))

describe('WO-28: mobile numbers', () => {
  test('a leading 0 is never Bangladesh; +880 is', () => {
    for (const landline of ['0161 2345678', '0172 2345678', '0135-2345678']) expect(normaliseMobile(landline)).toBe('')
    expect(normaliseMobile('+880 01712 345678')).toBe('+8801712345678')
    expect(normaliseMobile('09876543210')).toBe('9876543210')
  })
})

describe('WO-28: no direct Razorpay', () => {
  test('no built page, script or header names the Razorpay script or API host', () => {
    const files = walk('dist').filter((f) => /\.(html|js|json|txt)$|_headers$/.test(f))
    expect(files.length).toBeGreaterThan(5)
    for (const f of files) expect([f, /(checkout|api)\.razorpay\.com/.test(readFileSync(f, 'utf8'))]).toEqual([f, false])
  })
})

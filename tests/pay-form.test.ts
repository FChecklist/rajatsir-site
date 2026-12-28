// Project: RAJATSIR | Version: 1.6.1 | Change ID: WO-28 | Date: 2026-12-24
// Purpose: mobile number forms are read correctly, and no built file or header loads or calls Razorpay.
import { describe, expect, test } from 'bun:test'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { normaliseMobile } from '../src/shared/booking'

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]))

describe('WO-28: mobile numbers', () => {
  test('a leading 0 before the usual 10-digit mobile is dropped; other numbers are kept as typed (any country, 28 Dec 2026)', () => {
    expect(normaliseMobile('09876543210')).toBe('9876543210')
    expect(normaliseMobile('0161 2345678')).toBe('01612345678')
  })
})

describe('WO-28: no direct Razorpay', () => {
  test('no built page, script or header names the Razorpay script or API host', () => {
    const files = walk('dist').filter((f) => /\.(html|js|json|txt)$|_headers$/.test(f))
    expect(files.length).toBeGreaterThan(5)
    for (const f of files) expect([f, /(checkout|api)\.razorpay\.com/.test(readFileSync(f, 'utf8'))]).toEqual([f, false])
  })
})

// New-work plan step 11: the country code list and the number that is sent.
import { describe, expect, test } from 'bun:test'
import { normaliseMobile } from '../src/shared/booking'
import { COUNTRIES, composeMobile, countryFromTrace, findCountry } from '../src/shared/phone'

describe('mobile number with a country code', () => {
  test('the country is taken from the trace answer; unknown gives nothing', () => {
    expect(countryFromTrace('fl=1\nloc=GB\n')).toBe('GB')
    expect(countryFromTrace('loc=XX\n')).toBe('')
    expect(countryFromTrace('<!doctype html>')).toBe('')
    expect(findCountry('IN')?.dial).toBe('91')
    expect(COUNTRIES.length).toBeGreaterThan(200)
  })
  test('what is sent is accepted by the booking rules', () => {
    expect(composeMobile('IN', '98765 43210')).toBe('+91 98765 43210')
    expect(normaliseMobile(composeMobile('IN', '98765 43210'))).toBe('9876543210')
    expect(normaliseMobile(composeMobile('IN', '919876543210'))).toBe('9876543210')
    expect(normaliseMobile(composeMobile('IN', '09876543210'))).toBe('9876543210')
    expect(normaliseMobile(composeMobile('GB', '07700 900123'))).toBe('+447700900123')
    expect(composeMobile('IN', '+971 501234567')).toBe('+971 501234567')
  })
  test('a too-short number gets no code, so it is not made to look long enough', () => {
    expect(composeMobile('IN', '12345')).toBe('12345')
    expect(normaliseMobile(composeMobile('IN', '12345'))).toBe('')
    expect(composeMobile('IN', '')).toBe('')
  })
})

describe('a code typed without +', () => {
  test('is not doubled where national numbers are short, and a number that only begins like its code still gets it', () => {
    expect(composeMobile('AE', '971501234567')).toBe('+971501234567')
    expect(composeMobile('SG', '6591234567')).toBe('+6591234567')
    expect(composeMobile('IN', '9123456789')).toBe('+91 9123456789')
    expect(composeMobile('IT', '3931234567')).toBe('+39 3931234567')
    expect(composeMobile('CI', '0701234567')).toBe('+225 0701234567')
  })
})


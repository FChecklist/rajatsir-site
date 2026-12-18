/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: a failed sign-in link shows a plain message (audit P09-B2 m4). The success case shows nothing extra.
 */
import { describe, expect, test } from 'bun:test'
import { signInMessage } from '../src/lib/signin-message'

describe('1.4.6 m4: the sign-in result is not silent', () => {
  test('a failed link says what happened and what to do', () => {
    const m = signInMessage('?signin=failed')
    expect(m).toContain('did not work')
    expect(m).toContain('new code or a new link')
  })
  test('a successful sign-in and an ordinary visit show nothing extra', () => {
    expect(signInMessage('?signin=ok')).toBe('')
    expect(signInMessage('')).toBe('')
  })
})

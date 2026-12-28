import { describe, expect, test } from 'bun:test'
import { withAuthLock } from '../src/lib/auth-lock'

describe('auth lock', () => {
  test('uses the browser lock with the asked mode', async () => {
    const seen: string[] = []
    const before = Object.getOwnPropertyDescriptor(navigator, 'locks')
    Object.defineProperty(navigator, 'locks', { configurable: true, value: { request: (name: string, o: { mode: string }, run: () => unknown) => { seen.push(`${name}:${o.mode}`); return run() } } })
    try {
      expect(await withAuthLock('shared', async () => 1)).toBe(1)
      expect(await withAuthLock('exclusive', async () => 2)).toBe(2)
    } finally {
      if (before) Object.defineProperty(navigator, 'locks', before)
      else delete (navigator as { locks?: unknown }).locks
    }
    expect(seen).toEqual(['rs-auth:shared', 'rs-auth:exclusive'])
  })
})

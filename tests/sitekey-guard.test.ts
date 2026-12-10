// v1.3.0 deploy guard: a production build must not go out without the real Turnstile site key.
import { describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
// @ts-ignore plain Node module shared with vite.config.ts
import { sitekeyProblem } from '../scripts/sitekey-guard.mjs'

describe('sitekey guard', () => {
  test('empty, blank or missing key fails', () => {
    for (const k of [undefined, '', '   ']) expect(sitekeyProblem(k, undefined)).toContain('empty')
  })
  test("Cloudflare's test keys fail", () => {
    for (const k of ['1x00000000000000000000AA', '2x00000000000000000000AB', '3x00000000000000000000FF']) expect(sitekeyProblem(k, undefined)).toContain('TEST')
  })
  test('a real-looking key passes', () => {
    expect(sitekeyProblem('0x4AAAAAAAbcdEFgh12345', undefined)).toBe('')
  })
  test('local builds and tests pass only with ALLOW_TEST_SITEKEY=1', () => {
    expect(sitekeyProblem('', '1')).toBe('')
    expect(sitekeyProblem('', 'true')).not.toBe('')
  })
  test('the real vite build stops with no key and no override', () => {
    const env = { ...process.env, NODE_ENV: 'production', VITE_TURNSTILE_SITEKEY: '' } as Record<string, string | undefined>
    delete env.ALLOW_TEST_SITEKEY
    const r = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', 'dist-guard-check'], { env, encoding: 'utf8' })
    expect(r.status).not.toBe(0)
    expect((r.stdout ?? '') + (r.stderr ?? '')).toContain('sitekey guard')
  }, 120000) // a real vite build takes longer than the 5s default
})

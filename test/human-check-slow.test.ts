// Project RAJATSIR. Date 2026-12-30. Purpose: a slow answer from the human check service must not turn a real visitor away. No network is used.
import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import { verifyTurnstile } from '../functions/_lib/security'

const realFetch = globalThis.fetch
afterEach(() => { globalThis.fetch = realFetch })
const env = { TURNSTILE_SECRET: '1x0000000000000000000000000000000AA' } as never // Cloudflare's published test secret

describe('human check', () => {
  test('the check service is given at least 15 seconds', async () => {
    const spy = spyOn(AbortSignal, 'timeout')
    globalThis.fetch = (async () => new Response(JSON.stringify({ success: true }))) as unknown as typeof fetch
    expect(await verifyTurnstile(env, 'token', '')).toBe(true)
    expect(spy.mock.calls[0]![0]).toBeGreaterThanOrEqual(15_000)
    spy.mockRestore()
  })
})

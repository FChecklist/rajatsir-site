// Owner rule: payments are OFF until the owner says yes. The production project has the Razorpay and central-payment keys, so /api/checkout is shut by the
// switch PAYMENT_LIVE (exactly "1" opens it; never set in production). Without it nothing is checked, no order is opened and no row is written.
import { describe, expect, test } from 'bun:test'
import { makeEnv } from './d1-shim'
import { onRequestPost as checkout } from '../functions/api/checkout.js'

const KEYS = { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's', PAY_SERVICE_KEY: 'psk_test' }
const call = (env: unknown) =>
  checkout({
    request: new Request('https://coach.example/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://coach.example' }, body: JSON.stringify({ name: 'Asha Rao', startup: 'FreshCart', email: 'asha@example.com', phone: '+91 98765 43210', qty: 1, consent: { v: '2026-10-14', boxes: ['A', 'B', 'C'] }, t: 5000 }) }),
    env,
  } as never)
const tables = (sqlite: ReturnType<typeof makeEnv>['sqlite']) =>
  (sqlite.query("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((r) => r.name)
const count = (sqlite: ReturnType<typeof makeEnv>['sqlite'], t: string) => (sqlite.query(`SELECT COUNT(*) n FROM ${t}`).get() as { n: number }).n

describe('payment switch (PAYMENT_LIVE)', () => {
  test('without the switch (unset, or anything but the exact "1"): 410 with kind words, no network call, no order, no row in any payment table', async () => {
    const real = globalThis.fetch
    let calls = 0
    globalThis.fetch = (async () => { calls++; throw new Error('no network call may happen') }) as unknown as typeof fetch
    try {
      for (const v of [undefined, '', '0', 'true', 'yes', ' 1']) {
        const { env, sqlite } = makeEnv({ ...KEYS, ...(v === undefined ? {} : { PAYMENT_LIVE: v }) } as never)
        const before = tables(sqlite).map((t) => [t, count(sqlite, t)])
        const r = await call(env)
        expect([v, r.status]).toEqual([v, 410])
        const j = (await r.json()) as { error: string }
        expect(j.error).toBe("Payment on this page is not open. Rajat Sir's office confirms your booking by e-mail.")
        expect(JSON.stringify(j)).not.toMatch(/19,?999|\bRs\b/)
        expect(tables(sqlite).map((t) => [t, count(sqlite, t)])).toEqual(before) // nothing written anywhere
      }
      expect(calls).toBe(0)
    } finally {
      globalThis.fetch = real
    }
  })
  test('with the exact value "1" the old behaviour is unchanged: the request goes on to the checks (no verified e-mail = 401)', async () => {
    const { env } = makeEnv({ ...KEYS, PAYMENT_LIVE: '1' } as never)
    const r = await call(env)
    expect(r.status).toBe(401)
    expect(((await r.json()) as { code: string }).code).toBe('email-not-verified')
  })
  test('the old payment entry is the only one that opens an order: verify and webhook (they confirm an existing payment) are not behind the switch', async () => {
    const { readFileSync } = await import('node:fs')
    expect(readFileSync('functions/api/checkout.js', 'utf8')).toContain('env.PAYMENT_LIVE !== "1"')
    for (const f of ['verify.js', 'webhook.js']) expect(readFileSync('functions/api/' + f, 'utf8')).not.toContain('PAYMENT_LIVE')
  })
})

// Owner decision (10 Dec 2026): the legacy checkout is closed for good. It answers 410 whatever PAYMENT_LIVE is set to, opens no order and writes no row.
import { describe, expect, test } from 'bun:test'
import { makeEnv } from './d1-shim'
import { onRequestPost as checkout } from '../functions/api/checkout.js'


// Counts rows in every payment-ledger table that exists (names from migrations/0001_ledger_c.sql). 0 when none has a row.
const LEDGER_TABLES = ['payment', 'payment_attempt', 'payment_refund', 'webhook_log', 'event_seen']
const paymentRows = (sqlite: { query: (q: string) => { all: () => unknown[]; get: () => unknown } }) => {
  let total = 0
  for (const t of LEDGER_TABLES) {
    if (sqlite.query(`SELECT name FROM sqlite_master WHERE type='table' AND name='${t}'`).all().length)
      total += (sqlite.query(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n
  }
  return total
}

const KEYS = { RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 's', PAY_SERVICE_KEY: 'psk_test' }
const call = (env: unknown) =>
  checkout({
    request: new Request('https://coach.example/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://coach.example' }, body: '{}' }),
    env,
  } as never)

describe('legacy checkout is closed', () => {
  for (const v of [undefined, '', '0', '1']) {
    test(`PAYMENT_LIVE=${JSON.stringify(v)} still gets 410`, async () => {
      const { env, sqlite } = makeEnv({ ...KEYS, ...(v === undefined ? {} : { PAYMENT_LIVE: v }) } as never)
      expect((await call(env)).status).toBe(410)
      expect(paymentRows(sqlite)).toBe(0)
    })
  }
})

// Patch 1.4.1 (12 Dec 2026): the two older payment routes are closed too. No payment route stays open for release 1.
import { onRequestPost as verify, onRequest as verifyAny } from '../functions/api/verify.js'
import { onRequestPost as webhook, onRequest as webhookAny } from '../functions/api/webhook.js'

const postTo = (fn: (c: unknown) => Promise<Response> | Response, path: string, env: unknown) =>
  fn({ request: new Request('https://coach.example' + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://coach.example', 'x-razorpay-signature': 'anything' }, body: '{"event":"payment.captured"}' }), env } as never)

describe('legacy payment routes are closed (1.4.1)', () => {
  for (const [name, fn, path] of [['verify', verify, '/api/verify'], ['webhook', webhook, '/api/webhook']] as const) {
    for (const v of [undefined, '1']) {
      test(`${name} with PAYMENT_LIVE=${JSON.stringify(v)} answers 410 and writes nothing`, async () => {
        const { env, sqlite } = makeEnv({ ...KEYS, RAZORPAY_WEBHOOK_SECRET: 'whsec', ...(v === undefined ? {} : { PAYMENT_LIVE: v }) } as never)
        const res = await postTo(fn as never, path, env)
        expect(res.status).toBe(410)
        expect(paymentRows(sqlite)).toBe(0)
      })
    }
  }
})

describe('legacy payment routes answer 404 to GET (1.4.1)', () => {
  for (const [name, fn] of [['verify', verifyAny], ['webhook', webhookAny]] as const) {
    test(`${name} GET is 404`, async () => {
      const res = await (fn as never as { (c: unknown): Promise<Response> | Response })({ request: new Request('https://coach.example/api/' + name, { method: 'GET' }), env: {} } as never)
      expect(res.status).toBe(404)
    })
  }
})

// Follow-up (12-13 Dec 2026): the closed payment routes must make no outside call at all. A POST is answered 410 with no fetch
// to a payment provider (Razorpay), IT Services or anywhere else, and no database write. The test replaces the global fetch
// and fails if any call happens.
import { onRequestPost as verifyPost } from '../functions/api/verify.js'
import { onRequestPost as webhookPost } from '../functions/api/webhook.js'

describe('closed payment routes make no outside call (follow-up 1.4.x)', () => {
  const realFetch = globalThis.fetch
  const cases: Array<[string, (c: unknown) => Promise<Response> | Response]> = [
    ['checkout', checkout as never],
    ['verify', verifyPost as never],
    ['webhook', webhookPost as never],
  ]
  for (const [name, fn] of cases) {
    test(`${name} POST: 410 and no outside call, even with keys set`, async () => {
      const calls: string[] = []
      globalThis.fetch = (async (input: unknown) => {
        calls.push(String(input))
        return new Response('{}', { status: 200 })
      }) as typeof fetch
      try {
        const { env, sqlite } = makeEnv({ ...KEYS, RAZORPAY_WEBHOOK_SECRET: 'whsec', PAY_SERVICE_KEY: 'psk_test', PAYMENT_LIVE: '1' } as never)
        const res = await (fn as (c: unknown) => Promise<Response> | Response)({
          request: new Request('https://coach.example/api/' + name, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://coach.example' }, body: '{"event":"payment.captured"}' }),
          env,
        } as never)
        expect(res.status).toBe(410)
        expect(calls).toEqual([])
        expect(paymentRows(sqlite)).toBe(0)
      } finally {
        globalThis.fetch = realFetch
      }
    })
  }
})

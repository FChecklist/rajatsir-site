// Owner decision (10 Dec 2026): the legacy checkout is closed for good. It answers 410 whatever PAYMENT_LIVE is set to, opens no order and writes no row.
import { describe, expect, test } from 'bun:test'
import { makeEnv } from './d1-shim'
import { onRequestPost as checkout } from '../functions/api/checkout.js'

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
      expect((sqlite.query("SELECT name FROM sqlite_master WHERE type='table' AND name='payments'").all() as unknown[]).length).toBe(0)
    })
  }
})

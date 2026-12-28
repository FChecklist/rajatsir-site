// Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
// Purpose: payment for the 1st discussion is off by default and fails closed; when opened in a test, the amount is fixed by the server,
// and a booking is marked paid only when IT Services says so. No real network call is ever made.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { makeEnv, cookieFor, NOW_MS } from './d1-shim'
import { CALL_PAYMENTS_SQL, handleOrder, handleStatus, handleVerify, payOpen, type PayEnv } from '../functions/_lib/discussion-pay'
import { onRequestPost as liveOrder } from '../functions/api/discussion/order'
import { TERMS_ALLOW_PAYMENT } from '../src/shared/discussion-price'

const NOW = new Date(NOW_MS)
const ON = { DISCUSSION_PAY_LIVE: '1', PAY_SERVICE_KEY: 'test-site-key' }
const OPEN = { termsAllow: true, now: NOW }
const EMAIL = 'asha@college.test'
const ID = 'abcdef12-0000-4000-8000-000000000000'
const SIG = 'a'.repeat(64)

const realFetch = globalThis.fetch
let calls: { url: string; body: Record<string, unknown> }[] = []
let answer: (url: string, body: Record<string, unknown>) => unknown
const paidAnswer = (b: Record<string, unknown>, over: Record<string, unknown> = {}) => ({ ok: true, paid: true, amount_minor: 197200, currency: 'INR', razorpay_order_id: b.razorpay_order_id, ...over })
beforeEach(() => {
  calls = []
  answer = (url, b) => (url.endsWith('/order') ? { ok: true, keyId: 'key_test', orderId: 'order_1', amount_minor: b.amount_minor, currency: b.currency } : paidAnswer(b))
  globalThis.fetch = (async (input: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}'))
    calls.push({ url: String(input), body })
    return new Response(JSON.stringify(answer(String(input), body)), { status: 200 })
  }) as typeof fetch
})
afterEach(() => {
  globalThis.fetch = realFetch
})

function setup(over: Record<string, string> = ON) {
  const m = makeEnv(over as never)
  m.sqlite
    .query(`INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at) VALUES (?1,'2026-11-30','11:00','Asha Verma','+8801712345678',?2,'','h','x')`)
    .run(ID, EMAIL)
  return { env: m.env as PayEnv, sqlite: m.sqlite }
}
const req = async (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://rajatsir.test/api/discussion/order', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: await cookieFor(EMAIL), ...headers },
    body: JSON.stringify(body),
  })
const BODY = { ref: 'ABCDEF12', email: EMAIL }
const IN = { 'cf-ipcountry': 'IN' }
const rows = (s: ReturnType<typeof setup>['sqlite']) => s.query('SELECT * FROM call_payments').all() as { paid_at: string | null }[]
const proof = { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: SIG }

describe('switched off', () => {
  test('the code lock is off', () => expect(TERMS_ALLOW_PAYMENT).toBe(false))

  test('the live route answers 503 even with every setting present: no outside call, no row', async () => {
    const { env, sqlite } = setup()
    const r = await liveOrder({ request: await req(BODY, IN), env } as never)
    expect(r.status).toBe(503)
    expect(calls).toEqual([])
    expect(rows(sqlite)).toEqual([])
  })

  test('any missing or wrong setting keeps it closed', async () => {
    const cases: Record<string, string>[] = [{}, { PAY_SERVICE_KEY: 'k' }, { DISCUSSION_PAY_LIVE: '1' }, { ...ON, DISCUSSION_PAY_LIVE: 'true' }, { ...ON, AUTH_SECRET: '' }, { ...ON, IP_SALT_SECRET: '' }]
    for (const over of cases) {
      const { env } = setup(over)
      expect(payOpen(env, OPEN)).toBe(false)
      expect((await handleOrder(await req(BODY, IN), env, OPEN)).status).toBe(503)
      expect(await handleStatus(await req(BODY), env, OPEN).json()).toEqual({ ok: true, on: false } as never)
    }
    expect(calls).toEqual([])
  })

  test('verify with no order on file makes no outside call', async () => {
    const { env } = setup()
    expect((await handleVerify(await req(proof), env)).status).toBe(404)
    expect(calls).toEqual([])
  })
})

describe('opened in a test only', () => {
  test('India pays Rs 1,972; an amount sent by the browser is ignored', async () => {
    const { env } = setup()
    const r = await handleOrder(await req({ ...BODY, amount: 1, amount_minor: 1, currency: 'USD' }, IN), env, OPEN)
    expect(r.status).toBe(200)
    expect(calls[0]!.url).toBe('https://itservices-rajat-agarwal.pages.dev/api/pay/order')
    expect(calls[0]!.body).toMatchObject({ site: 'rajat-agarwal-startup-coach.pages.dev', amount_minor: 197200, currency: 'INR', payment_ref: 'DISC-ABCDEF12' })
  })

  test('outside India pays US$25, and the chosen country wins over the header', async () => {
    const cases: [Record<string, string>, Record<string, string>][] = [
      [BODY, { 'cf-ipcountry': 'BD' }],
      [{ ...BODY, country: 'US' }, IN],
    ]
    for (const [body, headers] of cases) {
      calls = []
      const { env } = setup()
      expect((await handleOrder(await req(body, headers), env, OPEN)).status).toBe(200)
      expect(calls[0]!.body).toMatchObject({ amount_minor: 2500, currency: 'USD' })
    }
  })

  test('unknown country and no choice: refused', async () => {
    const { env } = setup()
    expect((await handleOrder(await req(BODY), env, OPEN)).status).toBe(422)
    expect(calls).toEqual([])
  })

  test('only the signed-in owner of the booking can open an order', async () => {
    const { env } = setup()
    expect((await handleOrder(await req(BODY, { ...IN, cookie: '' }), env, OPEN)).status).toBe(401)
    expect((await handleOrder(await req({ ...BODY, ref: '00000000' }, IN), env, OPEN)).status).toBe(404)
    expect(calls).toEqual([])
  })

  test('a second try gives the same order back; a wrong amount from IT Services is refused', async () => {
    const { env } = setup()
    await handleOrder(await req(BODY, IN), env, OPEN)
    await handleOrder(await req(BODY, IN), env, OPEN)
    expect(calls.length).toBe(1)
    const other = setup()
    answer = () => ({ ok: true, keyId: 'k', orderId: 'order_2', amount_minor: 100, currency: 'INR' })
    expect((await handleOrder(await req(BODY, IN), other.env, OPEN)).status).toBe(502)
    expect(rows(other.sqlite)).toEqual([])
  })

  test('paid is recorded only on a matching answer; then no second order', async () => {
    const { env, sqlite } = setup()
    await handleOrder(await req(BODY, IN), env, OPEN)
    for (const bad of [{ paid: false }, { amount_minor: 100 }, { currency: 'USD' }, { ok: false }]) {
      answer = (_u, b) => paidAnswer(b, bad)
      expect((await handleVerify(await req(proof), env)).status).toBeGreaterThanOrEqual(400)
      expect(rows(sqlite)[0]!.paid_at).toBeNull()
    }
    answer = (_u, b) => paidAnswer(b)
    expect((await handleVerify(await req(proof), env)).status).toBe(200)
    expect(rows(sqlite)[0]!.paid_at).not.toBeNull()
    expect((await handleOrder(await req(BODY, IN), env, OPEN)).status).toBe(409)
  })

  test('the migration file and the table the code creates are the same', () => {
    const sql = readFileSync('migrations/0007_call_payments.sql', 'utf8').replace(/\r/g, '').replace(/^--.*\n/gm, '').trim()
    expect(sql).toBe(CALL_PAYMENTS_SQL.replace(/\r/g, ''))
  })
})

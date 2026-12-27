// Project: RAJATSIR | Version: 1.7.1 | Change ID: CHG-RAJATSIR-20261227-BOOKINGS | Date: 2026-12-27
// Purpose: the owner's booking list answers only to the owner's key and returns no connection-address hash.
import { describe, expect, test } from 'bun:test'
// @ts-expect-error plain JS route
import { onRequestGet, onRequest } from '../functions/api/owner/bookings.js'
import { makeEnv } from './d1-shim'

const KEY = 'k'.repeat(32)
const call = (env: unknown, auth?: string) =>
  onRequestGet({ env, request: new Request('https://x.test/api/owner/bookings', { headers: auth ? { authorization: auth } : {} }) })

function seeded(over: Record<string, string> = { OWNER_LEDGER_KEY: KEY }) {
  const made = makeEnv(over as never)
  const add = made.sqlite.query(
    'INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)',
  )
  add.run('abcdef12-0000', '2099-01-02', '11:00', 'Asha', '9876543210', 'asha@x.test', 'deck', 'hash-secret', 'now')
  add.run('99999999-0000', '2000-01-02', '11:00', 'Old', '9876543211', 'old@x.test', '', 'hash-old', 'then')
  return made
}

describe('GET /api/owner/bookings', () => {
  test('no key, a wrong key or a site with no key set: 404', async () => {
    const { env } = seeded()
    expect((await call(env)).status).toBe(404)
    expect((await call(env, 'Bearer ' + 'x'.repeat(32))).status).toBe(404)
    expect((await call(seeded({}).env, 'Bearer ' + KEY)).status).toBe(404)
  })
  test('the owner sees coming bookings only, without the address hash', async () => {
    const r = await call(seeded().env, 'Bearer ' + KEY)
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control')).toBe('no-store')
    const j = (await r.json()) as { bookings: Record<string, string>[] }
    expect(j.bookings.map((b) => b.ref)).toEqual(['ABCDEF12'])
    expect(j.bookings[0].mobile).toBe('9876543210')
    expect(JSON.stringify(j)).not.toContain('hash-')
  })
  test('other methods: 404', () => {
    expect(onRequest().status).toBe(404)
  })
})

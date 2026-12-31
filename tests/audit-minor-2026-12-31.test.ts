// Project RAJATSIR, unreleased, change CHG-RAJATSIR-20261231-AUDITMINOR, 31 Dec 2026.
// Purpose: keep the small audit fixes RJS-12, RJS-14, RJS-15 and RJS-17 in place. No mail is sent and no live database is used.
import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { handleBooking, BOOKINGS_PER_DAY_GLOBAL } from '../functions/_lib/booking'
import { addDays } from '../src/shared/booking'
import { cookieFor, makeEnv, post } from './d1-shim'

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))

describe('RJS-15: every setting the server code reads is declared, and the unused helpers are gone', () => {
  test('each env.NAME in functions/ is listed in functions/_lib/env.ts', () => {
    const declared = read('functions/_lib/env.ts')
    const used = new Set(files('functions').flatMap((f) => [...read(f).matchAll(/\benv\.([A-Z][A-Z0-9_]*)/g)].map((m) => m[1]!)))
    expect([...used].filter((n) => !new RegExp(`\\b${n}\\??:`).test(declared))).toEqual([])
  })
  test('the dead limiter file and the old payment write helpers are not there', () => {
    expect(files('functions').some((f) => f.endsWith('_limit.js'))).toBe(false)
    expect(read('functions/api/_ledgerc.js')).not.toMatch(/function (openPayment|markPaid|recordAttempt|recordRefund|logWebhook)\b/)
  })
})

describe('RJS-17: the build workflow runs project code with a read-only token', () => {
  const yml = read('.github/workflows/p09-build.yml')
  const [build, publish] = yml.split('\n  publish:\n') as [string, string]
  test('the build job cannot write; only the hand-ticked publish job can', () => {
    expect(build).not.toContain('contents: write')
    expect(publish).toContain('contents: write')
    expect(publish).toContain('if: inputs.push_dist')
    expect(publish).not.toMatch(/bun (install|run|test)/)
  })
  test('every action is pinned by a full commit SHA', () => {
    for (const m of yml.matchAll(/uses: (\S+)/g)) expect(m[1]!).toMatch(/@[0-9a-f]{40}$/)
  })
})

const NOW = new Date('2026-11-28T10:00:00Z')
const book = async (env: ReturnType<typeof makeEnv>['env'], day: number, ip = '203.0.113.7') => {
  const b = { date: addDays('2026-11-28', day), slot: '11:00', name: 'Asha Verma', mobile: '98765 43210', email: 'asha@startup.test', purpose: 'Deck review' }
  const r = await handleBooking(post(b, ip, { cookie: await cookieFor(b.email, 'test-auth', NOW.getTime()) }, '/api/booking'), env, NOW)
  return { status: r.status, body: (await r.json()) as Record<string, unknown> }
}

describe('RJS-12: a local test mail row is not reported as on its way', () => {
  test('stub mode: the booking is saved, and mailed and alerted are both false', async () => {
    const { env } = makeEnv({ BOOKING_MAIL_LIVE: '1' })
    const r = await book(env, 40)
    expect(r.status).toBe(200)
    expect(r.body).toMatchObject({ ok: true, mailed: false, alerted: false })
  })
})

describe('RJS-14: the site-wide daily limit counts saved bookings, not tries', () => {
  test('many refused tries for a taken day do not use up the site-wide limit', async () => {
    const { env, sqlite } = makeEnv()
    expect((await book(env, 40)).status).toBe(200)
    // Another visitor's row is stored directly so the next request meets a taken day.
    sqlite.run("UPDATE call_bookings SET email = 'other@x.test'")
    expect((await book(env, 40)).status).toBe(409)
    expect(sqlite.query("SELECT * FROM rate_hits WHERE bucket = 'form:call'").all()).toEqual([]) // tries are no longer counted site-wide
    expect((await book(env, 41, '198.51.100.2')).status).toBe(200)
  })
  test('once that many bookings are saved within 24 hours, the next one is refused', async () => {
    const { env, sqlite } = makeEnv()
    expect((await book(env, 40)).status).toBe(200)
    for (let i = 0; i < BOOKINGS_PER_DAY_GLOBAL; i++)
      sqlite.run(`INSERT INTO call_bookings (id, slot_date, slot_time, name, mobile, email, purpose, ip_hash, created_at) VALUES ('x${i}', '2030-01-01', 't${i}', 'n', '1', 'e@x.test', '', 'h', '${NOW.toISOString()}')`)
    expect((await book(env, 41, '198.51.100.2')).status).toBe(429)
  })
})

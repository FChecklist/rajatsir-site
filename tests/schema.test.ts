/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: first-use schema tests. 1.4.6: the test database answers the column check (PRAGMA table_info) that adds the 18-or-older column.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { SCHEMA_SQL, ensureSchema } from '../functions/_lib/schema'
import { makeEnv } from './d1-shim'

const norm = (s: string) => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()
const fromFile = (f: string) =>
  readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .split(';')
    .map(norm)
    .filter(Boolean)

describe('first-use schema', () => {
  test('is exactly the statements in migrations 0004, 0005 and 0006 (no drift)', () => {
    expect(SCHEMA_SQL.map(norm)).toEqual([...fromFile('0004_enquiries.sql'), ...fromFile('0005_email_login.sql'), ...fromFile('0006_call_bookings.sql')])
  })
  test('creates the tables on an empty database, and running it again changes nothing', async () => {
    const { Database } = await import('bun:sqlite')
    const raw = new Database(':memory:')
    const stmt = (sql: string) => ({ run: () => raw.query(sql).run(), all: () => ({ results: raw.query(sql).all() }) })
    const db = { prepare: (s: string) => stmt(s), batch: async (xs: { run: () => void }[]) => xs.forEach((x) => x.run()) }
    const env = { DB: db } as never
    await ensureSchema(env)
    await ensureSchema(env)
    const names = (raw.query("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map((r) => r.name)
    for (const t of ['enquiries', 'rate_hits', 'outbox_emails', 'email_login', 'email_login_log']) expect(names).toContain(t)
    for (const s of SCHEMA_SQL) raw.query(s).run() // idempotent
  })
  test('the handlers create their own tables: start works on a database with none', async () => {
    const { handleStart } = await import('../functions/_lib/auth')
    const { Database } = await import('bun:sqlite')
    const raw = new Database(':memory:')
    const mk = (sql: string, vals: unknown[] = []) => ({
      bind: (...v: unknown[]) => mk(sql, v),
      run: async () => raw.query(sql).run(...(vals as never[])),
      first: async () => raw.query(sql).get(...(vals as never[])) ?? null,
      all: async () => ({ results: raw.query(sql).all(...(vals as never[])) }),
      exec: () => raw.query(sql).run(...(vals as never[])),
    })
    const db = { prepare: (s: string) => mk(s), batch: async (xs: { exec: () => void }[]) => xs.forEach((x) => x.exec()) }
    const { env } = makeEnv()
    const real = globalThis.fetch
    globalThis.fetch = (async () => new Response(JSON.stringify({ success: true }))) as unknown as typeof fetch
    try {
      const r = await handleStart(
        new Request('https://x.test/api/auth/start', { method: 'POST', headers: { 'content-type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: JSON.stringify({ email: 'a@b.co', turnstileToken: 't' }) }),
        { ...env, DB: db as never },
        Date.now(),
      )
      expect(r.status).toBe(200)
      expect(raw.query('SELECT COUNT(*) n FROM outbox_emails').get()).toEqual({ n: 1 })
    } finally {
      globalThis.fetch = real
    }
  })
  // 1.4.6 (audit P09-A2 M-04): two first requests can both add the column; the second gets "duplicate column" and must not fail.
  test('two first requests racing to add the 18-or-older column: the second one is fine', async () => {
    const added = new Set<string>()
    const db = {
      prepare: (sql: string) => ({
        run: async () => {
          if (sql.startsWith('ALTER')) {
            const t = sql.split(' ')[2]!
            if (added.has(t)) throw new Error('duplicate column name: adult_confirmed_at')
            added.add(t)
          }
          return { success: true }
        },
        all: async () => ({ results: [] }), // this instance still sees the column missing
      }),
      batch: async () => [],
    }
    await expect(ensureSchema({ DB: db } as never)).resolves.toBeUndefined()
    expect(added.size).toBe(2)
  })
})

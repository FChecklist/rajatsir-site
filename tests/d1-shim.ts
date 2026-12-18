/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: shared test helpers (a real SQLite database for the handlers). 1.4.6: the sample enquiry ticks the 18-or-older box.
 */
// Test boundary: a real SQLite database (bun:sqlite) running the real migration file,
// exposed through the small part of the D1 API the handlers use.
import { Database } from 'bun:sqlite'
import { readFileSync, readdirSync } from 'node:fs'
import type { Env } from '../functions/_lib/env'
import { mintSession } from '../functions/_lib/session'

class Stmt {
  private args: unknown[] = []
  constructor(private db: Database, private sql: string) {}
  bind(...a: unknown[]) { this.args = a; return this }
  // Like D1: run() reports how many rows changed, so a conditional UPDATE can tell whether it won.
  async run() { const r = this.db.query(this.sql).run(...(this.args as never[])); return { success: true, meta: { changes: r.changes } } }
  async first<T>() { return (this.db.query(this.sql).get(...(this.args as never[])) as T) ?? null }
  async all<T>() { return { results: this.db.query(this.sql).all(...(this.args as never[])) as T[] } }
  exec() { this.db.query(this.sql).run(...(this.args as never[])) }
}

export function makeDb() {
  const sqlite = new Database(':memory:')
  const dir = new URL('../migrations/', import.meta.url)
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) sqlite.exec(readFileSync(new URL(f, dir), 'utf8'))
  const d1 = {
    prepare: (sql: string) => new Stmt(sqlite, sql),
    batch: async (stmts: Stmt[]) => { stmts.forEach((s) => s.exec()); return [] },
  }
  return { sqlite, d1: d1 as unknown as D1Database }
}

export function makeEnv(over: Partial<Env> = {}) {
  const { sqlite, d1 } = makeDb()
  const env: Env = {
    DB: d1,
    MAIL_MODE: 'stub',
    OWNER_EMAIL: 'owner@example.test',
    MAIL_FROM: 'site@example.test',
    TURNSTILE_SECRET: 'test-secret',
    IP_SALT_SECRET: 'test-salt',
    AUTH_SECRET: 'test-auth',
    ...over,
  }
  return { env, sqlite }
}

export const GOOD = {
  kind: 'contact',
  name: 'Asha Verma',
  email: 'asha@college.test',
  phone: '+91 98765 43210',
  institute: 'ABC Institute of Technology',
  role: 'Faculty-Staff',
  message: 'Please call about a campus workshop.',
  consent: true,
  adult: true, // 1.4.6: the "18 or older" tick is required
}

export const NOW_MS = Date.parse('2026-10-23T10:00:00Z')
export const cookieFor = async (email: string, secret = 'test-auth', at = NOW_MS) => 'rs_session=' + (await mintSession(secret, email, at))
export const ASHA_COOKIE = await cookieFor('asha@college.test')

export function post(body: unknown, ip = '203.0.113.7', headers: Record<string, string> = {}, path = '/api/enquiry') {
  return new Request('https://rajatsir.test' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'CF-Connecting-IP': ip, cookie: ASHA_COOKIE, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

/** Mock only the Turnstile and Resend network boundaries. */
export function mockNetwork(turnstileOk = true, resend: 'ok' | 'fail' | 'off' = 'off') {
  const calls: { url: string; init?: RequestInit }[] = []
  const real = globalThis.fetch
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    calls.push({ url: u, init })
    if (u.includes('challenges.cloudflare.com')) return new Response(JSON.stringify({ success: turnstileOk }))
    if (u.includes('api.resend.com')) return new Response('{}', { status: resend === 'ok' ? 200 : 500 })
    throw new Error('unexpected network call ' + u)
  }) as typeof fetch
  return { calls, restore: () => { globalThis.fetch = real } }
}

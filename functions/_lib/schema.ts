/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: creates the tables the Functions need on first use (migrations 0004, 0005 and 0006), and adds the "18 or older" confirmation column to the two
 * form tables when an older database does not have it yet (audit P09-A1, F03).
 */
// The tables the new Functions need (migrations/0004_enquiries.sql, 0005_email_login.sql and 0006_call_bookings.sql), created on first use.
// Why: the production database can be changed only through the Cloudflare dashboard or a token with D1 rights; a
// Function can always reach its own database. Every statement is CREATE ... IF NOT EXISTS, so running it again is a no-op.
// tests/schema.test.ts proves this list is identical to the two migration files, so they cannot drift apart.
import type { Env } from './env'
import { capKey } from '../../src/shared/cap-key'

export const SCHEMA_SQL: string[] = [
  `CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('contact','appointment')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  institute TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  preferred_date TEXT NOT NULL DEFAULT '',
  preferred_slot TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT '',
  consent_at TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'pending'
)`,
  `CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_enquiries_email ON enquiries(email)`,
  `CREATE TABLE IF NOT EXISTS rate_hits (
  bucket TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (bucket, window_start)
)`,
  `CREATE TABLE IF NOT EXISTS outbox_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_addr TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS email_login (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  link_id TEXT NOT NULL,
  link_hash TEXT NOT NULL,
  created_ms INTEGER NOT NULL,
  expires_ms INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  locked_until_ms INTEGER NOT NULL DEFAULT 0,
  used_ms INTEGER NOT NULL DEFAULT 0
)`,
  `CREATE TABLE IF NOT EXISTS email_login_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at_ms INTEGER NOT NULL,
  email_hash TEXT NOT NULL,
  event TEXT NOT NULL,
  ip_hash TEXT NOT NULL DEFAULT ''
)`,
  `CREATE INDEX IF NOT EXISTS idx_login_log_at ON email_login_log(at_ms)`,
  `CREATE TABLE IF NOT EXISTS call_bookings (
  id TEXT PRIMARY KEY,
  slot_date TEXT NOT NULL,
  slot_time TEXT NOT NULL,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (slot_date, slot_time)
)`,
  `CREATE INDEX IF NOT EXISTS idx_call_bookings_date ON call_bookings(slot_date)`,
]

/**
 * Columns added after a table first existed. SQLite has no "ADD COLUMN IF NOT EXISTS", so we look first and add only when missing.
 * Why here and not in a migration: the production database is changed only by the owner, and a missing column would make every
 * booking fail. This way the column appears by itself the first time a form is used.
 */
const ADDED_COLUMNS: { table: string; column: string; sql: string }[] = [
  { table: 'call_bookings', column: 'adult_confirmed_at', sql: "ALTER TABLE call_bookings ADD COLUMN adult_confirmed_at TEXT NOT NULL DEFAULT ''" },
  { table: 'enquiries', column: 'adult_confirmed_at', sql: "ALTER TABLE enquiries ADD COLUMN adult_confirmed_at TEXT NOT NULL DEFAULT ''" },
  // The normalised e-mail key that the per-address caps count (src/shared/cap-key.ts). Filled for old rows when the column is added.
  { table: 'call_bookings', column: 'cap_key', sql: "ALTER TABLE call_bookings ADD COLUMN cap_key TEXT NOT NULL DEFAULT ''" },
  { table: 'enquiries', column: 'cap_key', sql: "ALTER TABLE enquiries ADD COLUMN cap_key TEXT NOT NULL DEFAULT ''" },
]

/**
 * Adds each missing column once, then fills the cap key of old rows. The fill runs on the first use of each isolate and again before every
 * cap count (fillCapKeys), so a row that still has no key is filled by the next request that counts it. A fill that fails throws, and the
 * next request tries again. Two requests racing to add a column: the second gets "duplicate column", which means the column is there.
 */
async function ensureColumns(env: Env): Promise<void> {
  for (const c of ADDED_COLUMNS) {
    // PRAGMA table_info lists the columns a table has today.
    const info = await env.DB.prepare(`PRAGMA table_info(${c.table})`).all<{ name: string }>()
    if (!(info.results ?? []).some((r) => r.name === c.column)) {
      try {
        await env.DB.prepare(c.sql).run()
      } catch (e) {
        if (!/duplicate column/i.test(String((e as Error)?.message ?? e))) throw e
      }
    }
    if (c.column === 'cap_key') await fillCapKeys(env, c.table)
  }
}

/**
 * Fills the cap key for rows that still have an empty one (rows written before the column existed, or by an older release during a rollback).
 * Called on the first use of each isolate and before every cap count, so such a row is filled by the next request that counts.
 */
export async function fillCapKeys(env: Env, table: string): Promise<void> {
  const rows = await env.DB.prepare(`SELECT DISTINCT email FROM ${table} WHERE cap_key = ''`).all<{ email: string }>()
  for (const r of rows.results ?? []) {
    await env.DB.prepare(`UPDATE ${table} SET cap_key = ?1 WHERE email = ?2 AND cap_key = ''`).bind(capKey(r.email), r.email).run()
  }
}

const done = new WeakMap<object, Promise<void>>()

/** Creates the tables once per database per running instance. */
export function ensureSchema(env: Env): Promise<void> {
  let p = done.get(env.DB)
  if (!p) {
    // Tables first, then the added columns (the columns need their table to exist).
    p = env.DB.batch(SCHEMA_SQL.map((s) => env.DB.prepare(s)))
      .then(() => ensureColumns(env))
      .then(
        () => undefined,
        (e) => {
          done.delete(env.DB) // try again on the next request
          throw e
        },
      )
    done.set(env.DB, p)
  }
  return p
}

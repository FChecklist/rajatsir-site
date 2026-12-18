/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: small database helpers (rate counter, enquiry save, e-mail status). 1.4.6 (audit F03): an enquiry also stores the server receipt time of the request that carried the "18 or older" tick.
 */
import type { Env } from './env'
import type { EnquiryInput } from '../../src/shared/enquiry'

export const RETENTION_MONTHS = 18

/**
 * Counter rows older than this are deleted. The longest window in use is one day, so two days keeps every window that can still count.
 * (1.4.6, audit P09-A5 F2 and P09-B5 M1: before this, nothing deleted the rows, so the table only grew.)
 */
export const COUNTER_KEEP_SECONDS = 2 * 86400
/** Every this many counter writes in one running instance, the old rows are deleted (about 1 in 50 writes). */
export const PRUNE_EVERY = 50
let counterWrites = 0

/** Deletes counter rows whose window ended more than COUNTER_KEEP_SECONDS ago. Returns how many rows were deleted. */
export async function pruneCounters(env: Env, nowMs: number): Promise<number> {
  const cutoff = Math.floor(nowMs / 1000) - COUNTER_KEEP_SECONDS
  const r = await env.DB.prepare('DELETE FROM rate_hits WHERE window_start < ?1').bind(cutoff).run()
  return r?.meta?.changes ?? 0
}

/** Fixed-window counter. Returns the hit count INCLUDING this call. */
export async function hit(env: Env, bucket: string, windowSeconds: number, nowMs: number): Promise<number> {
  const windowStart = Math.floor(nowMs / 1000 / windowSeconds) * windowSeconds
  const row = await env.DB.prepare(
    `INSERT INTO rate_hits (bucket, window_start, hits) VALUES (?1, ?2, 1)
     ON CONFLICT(bucket, window_start) DO UPDATE SET hits = hits + 1 RETURNING hits`,
  )
    .bind(bucket, windowStart)
    .first<{ hits: number }>()
  // Occasionally clear the old rows, so the table cannot grow without limit even if the owner's retention job never runs.
  if (++counterWrites % PRUNE_EVERY === 0) await pruneCounters(env, nowMs)
  return row?.hits ?? 1
}


export async function saveEnquiry(env: Env, id: string, v: EnquiryInput, ipHash: string, now: Date): Promise<void> {
  const ts = now.toISOString()
  // adult_confirmed_at is the server receipt time of the request that carried the 18-or-older tick (the browser sends no tick time).
  await env.DB.prepare(
    `INSERT INTO enquiries (id, kind, name, email, phone, institute, role, message, preferred_date, preferred_slot, mode, consent_at, ip_hash, created_at, adult_confirmed_at)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)`,
  )
    .bind(id, v.kind, v.name, v.email, v.phone, v.institute, v.role, v.message, v.preferredDate, v.preferredSlot, v.mode, ts, ipHash, ts, ts)
    .run()
}

export async function setEmailStatus(env: Env, id: string, status: string): Promise<void> {
  await env.DB.prepare('UPDATE enquiries SET email_status = ?1 WHERE id = ?2').bind(status, id).run()
}

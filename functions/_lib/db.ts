/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: small database helpers (rate counter, enquiry save, e-mail status). 1.4.6 (audit F03): an enquiry also stores the server receipt time of the request that carried the "18 or older" tick.
 */
import type { Env } from './env'
import type { EnquiryInput } from '../../src/shared/enquiry'

export const RETENTION_MONTHS = 18

/** Fixed-window counter. Returns the hit count INCLUDING this call. */
export async function hit(env: Env, bucket: string, windowSeconds: number, nowMs: number): Promise<number> {
  const windowStart = Math.floor(nowMs / 1000 / windowSeconds) * windowSeconds
  const row = await env.DB.prepare(
    `INSERT INTO rate_hits (bucket, window_start, hits) VALUES (?1, ?2, 1)
     ON CONFLICT(bucket, window_start) DO UPDATE SET hits = hits + 1 RETURNING hits`,
  )
    .bind(bucket, windowStart)
    .first<{ hits: number }>()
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

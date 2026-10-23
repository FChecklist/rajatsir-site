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

export async function purgeOld(env: Env, now: Date): Promise<void> {
  const cutoff = new Date(now)
  cutoff.setUTCMonth(cutoff.getUTCMonth() - RETENTION_MONTHS)
  await env.DB.batch([
    env.DB.prepare('DELETE FROM enquiries WHERE created_at < ?1').bind(cutoff.toISOString()),
    env.DB.prepare('DELETE FROM rate_hits WHERE window_start < ?1').bind(Math.floor(now.getTime() / 1000) - 2 * 86400),
  ])
}

export async function saveEnquiry(env: Env, id: string, v: EnquiryInput, ipHash: string, now: Date): Promise<void> {
  const ts = now.toISOString()
  await env.DB.prepare(
    `INSERT INTO enquiries (id, kind, name, email, phone, institute, role, message, preferred_date, preferred_slot, mode, consent_at, ip_hash, created_at)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)`,
  )
    .bind(id, v.kind, v.name, v.email, v.phone, v.institute, v.role, v.message, v.preferredDate, v.preferredSlot, v.mode, ts, ipHash, ts)
    .run()
}

export async function setEmailStatus(env: Env, id: string, status: string): Promise<void> {
  await env.DB.prepare('UPDATE enquiries SET email_status = ?1 WHERE id = ?2').bind(status, id).run()
}

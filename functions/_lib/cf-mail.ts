/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: sends the two booking mails through Cloudflare. 1.4.6 (audit P09-A8 MAJ-1): a send counts as "sent" only when Cloudflare names a recipient.
 */
// Sends one plain-text e-mail through Cloudflare Email Sending (the owner's default mail provider), for the two 1st-discussion booking mails only.
// Same request shape as the other FChecklist sites (marketing-ledger email/scripts/sender.gs, voter-list src/auth.ts):
//   POST https://api.cloudflare.com/client/v4/accounts/<account id>/email/sending/send, header "Authorization: Bearer <token>",
//   JSON { from: { address, name }, to: [address], reply_to, subject, text }.
// Secrets are read by NAME only (CLOUDFLARE_EMAIL_TOKEN, CLOUDFLARE_ACCOUNT_ID); no value is written in this repository.
// Never throws; the answer is 'sent' only when Cloudflare really accepted the message.
import type { Env } from './env'
import type { MailResult } from './mail'

export const BOOKING_FROM = { address: 'booking@rajatsir.com', name: 'Rajat Agarwal, Startup Coach' } as const
/** Replies to the booker's confirmation land here, and the owner's booking alert goes here. */
export const BOOKING_OWNER = 'rajatsiroffice@gmail.com'
/** The booking page waits for the answer (so "on its way" is said only when true). Each send gives up after this many milliseconds; the owner's alert and the booker's mail go one after the other, so a booking answer can wait about twice this. */
export const MAIL_TIMEOUT_MS = 5_000
const ACCOUNT_ID = /^[0-9a-f]{32}$/i
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').slice(0, 120)

export async function sendCloudflareMail(env: Env, to: string, subject: string, text: string, replyTo: string | undefined, now: Date): Promise<MailResult> {
  const token = (env.CLOUDFLARE_EMAIL_TOKEN ?? '').trim()
  const account = (env.CLOUDFLARE_ACCOUNT_ID ?? '').trim()
  const subj = oneLine(subject)
  if (!token || !ACCOUNT_ID.test(account)) {
    if (env.MAIL_MODE !== 'stub') return 'not_configured' // production without the two secrets: nothing is sent
    await env.DB.prepare('INSERT INTO outbox_emails (to_addr, subject, body, created_at) VALUES (?1,?2,?3,?4)').bind(to, subj, text, now.toISOString()).run()
    return 'stub' // local only, as for every other mail on this site
  }
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), MAIL_TIMEOUT_MS) // covers the answer and its body
  try {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/email/sending/send`, {
      signal: stop.signal,
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: BOOKING_FROM, to: [to], ...(replyTo ? { reply_to: replyTo } : {}), subject: subj, text }),
    })
    if (!r.ok) return 'failed'
    const j = (await r.json().catch(() => null)) as { success?: boolean; result?: { delivered?: unknown; queued?: unknown } } | null
    if (j?.success !== true) return 'failed'
    // "sent" only when Cloudflare names at least one recipient as delivered or queued. A bare success with no recipients is not a send (audit P09-A8 MAJ-1).
    const res = j.result
    const named = (Array.isArray(res?.delivered) ? res.delivered.length : 0) + (Array.isArray(res?.queued) ? res.queued.length : 0)
    return named > 0 ? 'sent' : 'failed'
  } catch {
    return 'failed'
  } finally {
    clearTimeout(timer)
  }
}

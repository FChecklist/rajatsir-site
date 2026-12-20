import type { Env } from './env'
import type { EnquiryInput } from '../../src/shared/enquiry'

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').slice(0, 120)

export type MailResult = 'sent' | 'stub' | 'not_configured' | 'failed'

/**
 * Plain text only, so nothing a visitor typed is ever interpreted as HTML.
 * With no Resend key and MAIL_MODE=stub (local only) the message goes to the outbox_emails table instead.
 */
export async function sendMail(env: Env, to: string, subject: string, text: string, replyTo: string | undefined, now: Date): Promise<MailResult> {
  const subj = oneLine(subject)
  // No default sender (1.4.6 round 20): with Resend configured, nothing is sent until MAIL_FROM is set.
  if (env.RESEND_API_KEY && !env.MAIL_FROM) return 'not_configured'
  if (!env.RESEND_API_KEY) {
    if (env.MAIL_MODE !== 'stub') return 'not_configured'
    await env.DB.prepare('INSERT INTO outbox_emails (to_addr, subject, body, created_at) VALUES (?1,?2,?3,?4)').bind(to, subj, text, now.toISOString()).run()
    return 'stub'
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject: subj,
        text,
      }),
    })
    return r.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}

export function renderOwnerMail(v: EnquiryInput, id: string): { subject: string; text: string } {
  const label = v.kind === 'appointment' ? 'Appointment request' : 'Enquiry'
  const lines = [
    `${label} (ref ${id})`,
    '',
    `Name: ${v.name}`,
    `E-mail (verified): ${v.email}`,
    `Phone: ${v.phone}`,
    `Institute: ${v.institute || '-'}`,
    `I am: ${v.role || '-'}`,
  ]
  if (v.kind === 'appointment') {
    lines.push(`Preferred date: ${v.preferredDate || '-'}`, `Preferred time: ${v.preferredSlot || '-'}`, `Mode: ${v.mode || '-'}`)
  }
  lines.push('', 'Message:', v.message || '-')
  return { subject: `${label} from ${v.name} (${v.institute || 'no institute given'})`, text: lines.join('\n') }
}

export function sendOwnerMail(env: Env, v: EnquiryInput, id: string, now: Date): Promise<MailResult> {
  const { subject, text } = renderOwnerMail(v, id)
  // No owner address configured: nothing is sent (the answer says so).
  if (!env.OWNER_EMAIL) return Promise.resolve<MailResult>('not_configured')
  return sendMail(env, env.OWNER_EMAIL, subject, text, v.email, now)
}

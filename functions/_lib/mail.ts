import type { Env } from './env'
import type { EnquiryInput } from '../../src/shared/enquiry'

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').slice(0, 120)

export function renderOwnerMail(v: EnquiryInput, id: string): { subject: string; text: string } {
  const label = v.kind === 'appointment' ? 'Appointment request' : 'Enquiry'
  const lines = [
    `${label} (ref ${id})`,
    '',
    `Name: ${v.name}`,
    `E-mail: ${v.email}`,
    `Phone: ${v.phone}`,
    `Institute: ${v.institute || '-'}`,
    `I am: ${v.role || '-'}`,
  ]
  if (v.kind === 'appointment') {
    lines.push(`Preferred date: ${v.preferredDate || '-'}`, `Preferred time: ${v.preferredSlot || '-'}`, `Mode: ${v.mode || '-'}`)
  }
  lines.push('', 'Message:', v.message || '-')
  return { subject: oneLine(`${label} from ${v.name} (${v.institute || 'no institute given'})`), text: lines.join('\n') }
}

/** Plain text only, so nothing the visitor typed is ever interpreted as HTML. */
export async function sendOwnerMail(
  env: Env,
  v: EnquiryInput,
  id: string,
  now: Date,
): Promise<'sent' | 'stub' | 'not_configured' | 'failed'> {
  const to = env.OWNER_EMAIL
  if (!to) return 'not_configured'
  const { subject, text } = renderOwnerMail(v, id)
  if (!env.RESEND_API_KEY) {
    if (env.MAIL_MODE !== 'stub') return 'not_configured'
    await env.DB.prepare('INSERT INTO outbox_emails (to_addr, subject, body, created_at) VALUES (?1,?2,?3,?4)')
      .bind(to, subject, text, now.toISOString())
      .run()
    return 'stub'
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM ?? to, to: [to], reply_to: v.email, subject, text }),
    })
    return r.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}

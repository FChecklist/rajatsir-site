import type { Env } from './env'
import type { EnquiryInput } from '../../src/shared/enquiry'

export const DEFAULT_OWNER = 'rajatsiroffice@gmail.com'
export const DEFAULT_FROM = 'Rajat Agarwal, Startup Coach <coaching@veridian-aios.com>'
const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').slice(0, 120)

export type MailResult = 'sent' | 'stub' | 'not_configured' | 'failed'

/**
 * Owner rule of 2 Dec 2026: every e-mail shows the Devanagari mark at its very top, in the text part and in the HTML part
 * (top centre, 6px bold). The message is escaped for HTML, so nothing a person typed is ever read as markup.
 */
export function markedMail(body: string): { text: string; html: string } {
  const safe = body.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return {
    text: `\u0967\u0969\u096f\n\n${body}`,
    html: `<!doctype html><html><body><div class="mark139 notranslate" lang="hi" translate="no" style="text-align:center;font-size:6px;font-weight:700;line-height:1">\u0967\u0969\u096f</div><div style="white-space:pre-wrap;font-family:sans-serif">${safe}</div></body></html>`,
  };
}

/**
 * The message is written as plain text and escaped in the HTML part, so nothing a visitor typed is ever read as HTML.
 * With no Resend key and MAIL_MODE=stub (local only) the message goes to the outbox_emails table instead.
 */
export async function sendMail(env: Env, to: string, subject: string, text: string, replyTo: string | undefined, now: Date): Promise<MailResult> {
  const subj = oneLine(subject)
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
        from: env.MAIL_FROM ?? DEFAULT_FROM,
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject: subj,
        ...markedMail(text),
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
    `Mobile: ${v.phone}`,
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
  return sendMail(env, env.OWNER_EMAIL ?? DEFAULT_OWNER, subject, text, v.email, now)
}

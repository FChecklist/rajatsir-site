/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the college enquiry API. 1.4.6 (audit F03): the server refuses a request without the "18 or older" tick (validation in shared/enquiry.ts).
 */
import type { Env } from './env'
import { normalise, validateEnquiry } from '../../src/shared/enquiry'
import { hashIp } from './security'
import { sessionMatches } from './session'
import { hit, saveEnquiryCapped, setEmailStatus } from './db'
import { readLimited } from './body'
import { fillCapKeys } from './schema'
import { sendOwnerMail } from './mail'
import { ensureSchema } from './schema'
import { APP_VERSION, ENQUIRY_OLD_PAGE_HINT } from '../../src/shared/enquiry'

export const LIMIT_PER_IP_PER_HOUR = 5
export const LIMIT_PER_FORM_PER_HOUR = 200
/** Enquiries one verified e-mail address may send in 24 hours (audit P09-A6 MAJOR-5, P09-B6 MAJOR-5). */
export const ENQUIRIES_PER_EMAIL_PER_DAY = 5

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  // Every answer says which release answered, so a cached page can ask the visitor to reload (audit P09-B3 M3).
  new Response(JSON.stringify({ version: APP_VERSION, ...(body as object) }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })

export async function handleEnquiry(request: Request, env: Env, now: Date = new Date()): Promise<Response> {
  const ct = request.headers.get('content-type') ?? ''
  if (!ct.includes('application/json')) return json(415, { ok: false, error: 'unsupported_media_type' })
  const len = Number(request.headers.get('content-length') ?? '0')
  if (len > 20_000) return json(413, { ok: false, error: 'too_large' })

  // The size of the bytes actually read is checked too: a request can be large without a Content-Length header (audit P09-A8).
  const text = await readLimited(request, 20_000)
  if (text === null) return json(413, { ok: false, error: 'too_large' })
  let raw: Record<string, unknown>
  try {
    const parsed = JSON.parse(text) as unknown
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('shape')
    raw = parsed as Record<string, unknown>
  } catch {
    return json(400, { ok: false, error: 'bad_json' })
  }

  // Honeypot: a real visitor never sees or fills this. Pretend success so bots learn nothing.
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return json(200, { ok: true })

  const v = normalise(raw)
  const errors = validateEnquiry(v, now)
  // A page from before 1.4.6 has no 18-or-older box. It does show the message under the comment box and the agree box, so the hint goes there.
  // The hint is put in front of the comment message, so it is never dropped (audit P09-A4 F-A4-02, P09-B4 m-3).
  if (errors.adult) errors.message = errors.message ? `${ENQUIRY_OLD_PAGE_HINT} ${errors.message}` : ENQUIRY_OLD_PAGE_HINT
  if (Object.keys(errors).length) return json(422, { ok: false, error: 'validation', fields: errors })

  // The e-mail address must have been verified in this browser (code or sign-in link).
  if (!(await sessionMatches(env.AUTH_SECRET, request, v.email, now.getTime()))) return json(401, { ok: false, error: 'email_not_verified' })

  const ip = request.headers.get('CF-Connecting-IP') ?? '0.0.0.0'
  let ipHash: string
  try {
    ipHash = await hashIp(env, ip, now)
  } catch {
    return json(500, { ok: false, error: 'misconfigured' })
  }

  await ensureSchema(env)
  const nowMs = now.getTime()
  const perIp = await hit(env, `ip:${v.kind}:${ipHash}`, 3600, nowMs)
  const perForm = await hit(env, `form:${v.kind}`, 3600, nowMs)
  if (perIp > LIMIT_PER_IP_PER_HOUR || perForm > LIMIT_PER_FORM_PER_HOUR) {
    return json(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': '3600' })
  }

  // A verified e-mail address may send only a few enquiries in 24 hours, whatever addresses it uses. The count and the save are one statement
  // (saveEnquiryCapped), so nothing is saved or mailed beyond the cap, even for requests that arrive together.
  await fillCapKeys(env, 'enquiries') // legacy rows get their key before the count (audit P09-A9 m-1)
  const id = crypto.randomUUID()
  const saved = await saveEnquiryCapped(env, id, v, ipHash, now, ENQUIRIES_PER_EMAIL_PER_DAY)
  if (!saved) return json(429, { ok: false, error: 'too_many_today' })
  const status = await sendOwnerMail(env, v, id, now)
  await setEmailStatus(env, id, status)
  // owner_alerted: the owner's alert really went out. Otherwise the page says the enquiry is saved and asks the visitor to write too (audit P09-A8).
  return json(200, { ok: true, ref: id.slice(0, 8), owner_alerted: status === 'sent' })
}

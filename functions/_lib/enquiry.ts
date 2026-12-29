// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
import type { Env } from './env'
import { normalise, validateEnquiry } from '../../src/shared/enquiry'
import { hashIp } from './security'
import { sessionMatches } from './session'
import { hit, saveEnquiry, setEmailStatus } from './db'
import { sendOwnerMail } from './mail'
import { ensureSchema } from './schema'
import { readLimited } from './body'

export const LIMIT_PER_IP_PER_HOUR = 5
export const LIMIT_PER_FORM_PER_HOUR = 200

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })

export async function handleEnquiry(request: Request, env: Env, now: Date = new Date()): Promise<Response> {
  const ct = request.headers.get('content-type') ?? ''
  if (!ct.includes('application/json')) return json(415, { ok: false, error: 'unsupported_media_type' })
  const len = Number(request.headers.get('content-length') ?? '0')
  if (len > 20_000) return json(413, { ok: false, error: 'too_large' })

  let raw: Record<string, unknown>
  const bodyText = await readLimited(request, 20_000)
  if (bodyText === null) return json(413, { ok: false, error: 'too_large' })
  try {
    const parsed: unknown = JSON.parse(bodyText)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('shape')
    raw = parsed as Record<string, unknown>
  } catch {
    return json(400, { ok: false, error: 'bad_json' })
  }

  // Honeypot: a real visitor never sees or fills this. Pretend success so bots learn nothing.
  if (typeof raw.website === 'string' && raw.website.trim() !== '') return json(200, { ok: true })

  const v = normalise(raw)
  const errors = validateEnquiry(v, now)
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

  const id = crypto.randomUUID()
  await saveEnquiry(env, id, v, ipHash, now)
  const status = await sendOwnerMail(env, v, id, now)
  await setEmailStatus(env, id, status)
  return json(200, { ok: true, ref: id.slice(0, 8) })
}

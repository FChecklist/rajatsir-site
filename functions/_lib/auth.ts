/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: e-mail sign-in. One e-mail carries BOTH options: a 6-digit passcode and a sign-in link. Either one signs the visitor in.
 * 1.4.6 (audit P09-A1, F05): opening the link (GET) only shows a page with one button. The button (POST) uses the link.
 * A mail scanner that opens the link first therefore no longer uses it up.
 */
// E-mail sign-in. One e-mail carries BOTH options: a 6-digit passcode and a sign-in link. Either one signs the visitor in.
import type { Env } from './env'
import { CODE_TTL_MS, LOCK_MS, MAX_TRIES, generateCode, generateToken, hashSecret, isCodeShape, safeEqual } from './passcode'
import { clearCookie, cookieHeader, mintSession, readSession } from './session'
import { hashIp, verifyTurnstile } from './security'
import { hit } from './db'
import { sendMail } from './mail'
import { ensureSchema } from './schema'

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/
export const LIMIT_START_PER_EMAIL_HOUR = 3
export const LIMIT_START_PER_IP_HOUR = 10
export const LIMIT_START_PER_EMAIL_DAY = 10 // audit B round 5: no more than 10 sign-in mails a day to one address, however many Turnstile tokens are solved
export const LIMIT_START_ALL_HOUR = 300
// S19 (1.4.2): code checks per IP per hour. Each code gives 5 tries, so this caps guesses from one address across many e-mails.
export const LIMIT_VERIFY_PER_IP_HOUR = 30
const NEXT = new Set(['book', 'contact', 'top'])

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } })

const isSecure = (r: Request) => new URL(r.url).protocol === 'https:'
const normEmail = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 150) : '')

async function log(env: Env, now: number, email: string, event: string, ipHash = '') {
  const eh = (await hashSecret(env.AUTH_SECRET!, 'link', 'log', email)).slice(0, 16)
  await env.DB.prepare('INSERT INTO email_login_log (at_ms, email_hash, event, ip_hash) VALUES (?1,?2,?3,?4)').bind(now, eh, event, ipHash).run()
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null
  try {
    const j = await request.json()
    return j && typeof j === 'object' && !Array.isArray(j) ? (j as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** POST /api/auth/start { email, turnstileToken, website } */
export async function handleStart(request: Request, env: Env, now: number = Date.now()): Promise<Response> {
  if (!env.AUTH_SECRET || !env.IP_SALT_SECRET) return json(500, { ok: false, error: 'misconfigured' })
  await ensureSchema(env)
  const b = await readJson(request)
  if (!b) return json(400, { ok: false, error: 'bad_request' })
  if (typeof b.website === 'string' && b.website.trim() !== '') return json(200, { ok: true }) // honeypot
  const email = normEmail(b.email)
  if (!EMAIL.test(email)) return json(422, { ok: false, error: 'bad_email' })

  const ip = request.headers.get('CF-Connecting-IP') ?? '0.0.0.0'
  const ipHash = await hashIp(env, ip, new Date(now))
  // Bot check first: an unverified request must not spend anyone's sign-in quota.
  if (!(await verifyTurnstile(env, typeof b.turnstileToken === 'string' ? b.turnstileToken : '', ip))) {
    return json(403, { ok: false, error: 'bot_check_failed' })
  }
  const eh = (await hashSecret(env.AUTH_SECRET, 'link', 'rl', email)).slice(0, 24)
  const over =
    (await hit(env, `auth:e:${eh}`, 3600, now)) > LIMIT_START_PER_EMAIL_HOUR ||
    (await hit(env, `auth:d:${eh}`, 86400, now)) > LIMIT_START_PER_EMAIL_DAY ||
    (await hit(env, `auth:i:${ipHash}`, 3600, now)) > LIMIT_START_PER_IP_HOUR ||
    (await hit(env, 'auth:all', 3600, now)) > LIMIT_START_ALL_HOUR
  if (over) return json(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': '3600' })


  const code = generateCode()
  const token = generateToken()
  const linkId = generateToken(8)
  await env.DB.prepare(
    `INSERT INTO email_login (email, code_hash, link_id, link_hash, created_ms, expires_ms, tries, locked_until_ms, used_ms)
     VALUES (?1,?2,?3,?4,?5,?6,0,0,0)
     ON CONFLICT(email) DO UPDATE SET code_hash=?2, link_id=?3, link_hash=?4, created_ms=?5, expires_ms=?6, tries=0, locked_until_ms=0, used_ms=0`,
  )
    .bind(email, await hashSecret(env.AUTH_SECRET, 'code', email, code), linkId, await hashSecret(env.AUTH_SECRET, 'link', email, token), now, now + CODE_TTL_MS)
    .run()

  const origin = new URL(request.url).origin
  const next = typeof b.next === 'string' && NEXT.has(b.next) ? b.next : 'book'
  const link = `${origin}/api/auth/link?id=${linkId}&e=${encodeURIComponent(email)}&t=${token}&next=${next}`
  const text = [
    `Your sign-in code is ${code}`,
    '',
    'Option 1: type this 6-digit code on the page.',
    'Option 2: open this sign-in link (works in the same browser or on your phone):',
    link,
    '',
    'Both expire in 15 minutes and work once. If you did not ask for this, ignore this e-mail: nothing happens.',
  ].join('\n')
  const result = await sendMail(env, email, `Your sign-in code: ${code}`, text, undefined, new Date(now))
  await log(env, now, email, 'issued:' + result, ipHash)
  if (result === 'failed' || result === 'not_configured') return json(502, { ok: false, error: 'mail_failed' })
  return json(200, { ok: true })
}

type Row = { code_hash: string; link_id: string; link_hash: string; expires_ms: number; tries: number; locked_until_ms: number; used_ms: number }

async function signIn(env: Env, request: Request, email: string, now: number, extra: Record<string, string> = {}) {
  await env.DB.prepare('UPDATE email_login SET used_ms=?1 WHERE email=?2').bind(now, email).run()
  await log(env, now, email, 'success')
  return cookieHeader(await mintSession(env.AUTH_SECRET!, email, now), isSecure(request)) + (extra.x ?? '')
}

/** POST /api/auth/verify { email, code } */
export async function handleVerify(request: Request, env: Env, now: number = Date.now()): Promise<Response> {
  if (!env.AUTH_SECRET || !env.IP_SALT_SECRET) return json(500, { ok: false, error: 'misconfigured' })
  await ensureSchema(env)
  const b = await readJson(request)
  if (!b) return json(400, { ok: false, error: 'bad_request' })
  // S19: count every code check per IP before looking at the e-mail, so one address cannot try many e-mails.
  const ipHash = await hashIp(env, request.headers.get('CF-Connecting-IP') ?? '0.0.0.0', new Date(now))
  if ((await hit(env, `auth:v:${ipHash}`, 3600, now)) > LIMIT_VERIFY_PER_IP_HOUR) return json(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': '3600' })
  const email = normEmail(b.email)
  const row = email ? await env.DB.prepare('SELECT * FROM email_login WHERE email=?1').bind(email).first<Row>() : null
  // Same answer whether or not a code exists for this address.
  const wrong = json(401, { ok: false, error: 'wrong_code' })
  if (!row || row.used_ms || row.expires_ms < now) return wrong
  if (row.locked_until_ms > now) return json(429, { ok: false, error: 'locked' })
  // Count the attempt first, atomically, so parallel guesses cannot all slip past the limit (audit B round 5).
  const counted = await env.DB.prepare('UPDATE email_login SET tries = tries + 1 WHERE email=?1 RETURNING tries').bind(email).first<{ tries: number }>()
  const attempts = counted?.tries ?? row.tries + 1
  if (attempts > MAX_TRIES) return json(429, { ok: false, error: 'locked' })
  const supplied = isCodeShape(b.code) ? b.code : '000000x'
  const ok = safeEqual(await hashSecret(env.AUTH_SECRET, 'code', email, supplied), row.code_hash) && isCodeShape(b.code)
  if (!ok) {
    const lock = attempts >= MAX_TRIES ? now + LOCK_MS : 0
    if (lock) await env.DB.prepare('UPDATE email_login SET locked_until_ms=?1 WHERE email=?2').bind(lock, email).run()
    await log(env, now, email, lock ? 'locked' : 'wrong')
    return lock ? json(429, { ok: false, error: 'locked' }) : wrong
  }
  const cookie = await signIn(env, request, email, now)
  return json(200, { ok: true, email }, { 'Set-Cookie': cookie })
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/**
 * GET /api/auth/link?id&e&t&next : the page that opens from the sign-in link in the e-mail.
 * It does NOT sign anyone in and does NOT touch the database. Why: some mail systems open every link in an e-mail to check it.
 * If that opening used up the link (and with it the 6-digit code), the visitor would be locked out. Only the button (POST) signs in.
 */
export function handleLinkPage(request: Request): Response {
  const u = new URL(request.url)
  const next = NEXT.has(u.searchParams.get('next') ?? '') ? (u.searchParams.get('next') as string) : 'book'
  const fields: Record<string, string> = {
    id: u.searchParams.get('id') ?? '',
    e: normEmail(u.searchParams.get('e')),
    t: u.searchParams.get('t') ?? '',
    next,
  }
  const hidden = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`)
    .join('')
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Confirm your sign-in</title></head>
<body style="font-family:sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5">
<h1 style="font-size:1.4rem">Confirm your sign-in</h1>
<p>Press the button once to sign in to the booking page of Rajat Sir on this device.</p>
<form method="post" action="/api/auth/link">${hidden}<button type="submit" style="font-size:1.1rem;padding:.7rem 1.2rem">Confirm sign-in</button></form>
<p>If you did not ask for this, close this page. Nothing happens.</p>
</body></html>`
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      // This page is only a form: it may send the button press to this site and run nothing else.
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  })
}

/**
 * GET shows the one-button page (handleLinkPage). POST (the button) signs the visitor in, once.
 * The values come from the form body on POST, so the sign-in token is not repeated in the address bar.
 */
export async function handleLink(request: Request, env: Env, now: number = Date.now()): Promise<Response> {
  if (request.method !== 'POST') return handleLinkPage(request)
  if (!env.AUTH_SECRET) return json(500, { ok: false, error: 'misconfigured' })
  await ensureSchema(env)
  const form = new URLSearchParams(await request.text())
  const email = normEmail(form.get('e'))
  const id = form.get('id') ?? ''
  const t = form.get('t') ?? ''
  const next = NEXT.has(form.get('next') ?? '') ? form.get('next') : 'book'
  const row = email ? await env.DB.prepare('SELECT * FROM email_login WHERE email=?1').bind(email).first<Row>() : null
  const fail = new Response(null, { status: 302, headers: { Location: '/?signin=failed#' + next, 'Cache-Control': 'no-store' } })
  if (!row || row.used_ms || row.expires_ms < now || row.locked_until_ms > now || !safeEqual(id, row.link_id)) return fail
  if (!safeEqual(await hashSecret(env.AUTH_SECRET, 'link', email, t), row.link_hash)) {
    await log(env, now, email, 'link-wrong')
    return fail
  }
  const cookie = await signIn(env, request, email, now)
  return new Response(null, { status: 302, headers: { Location: '/?signin=ok#' + next, 'Set-Cookie': cookie, 'Cache-Control': 'no-store' } })
}

/** GET /api/auth/me : who is signed in; renews the cookie so a browser that keeps visiting stays signed in. */
export async function handleMe(request: Request, env: Env, now: number = Date.now()): Promise<Response> {
  const s = await readSession(env.AUTH_SECRET, request.headers.get('cookie'), now)
  if (!s) return json(200, { ok: true, email: null })
  const headers: Record<string, string> = {}
  if (now - s.issuedMs > 86_400_000) headers['Set-Cookie'] = cookieHeader(await mintSession(env.AUTH_SECRET!, s.email, now), isSecure(request))
  return json(200, { ok: true, email: s.email }, headers)
}

export function handleLogout(request: Request): Response {
  return json(200, { ok: true }, { 'Set-Cookie': clearCookie(isSecure(request)) })
}

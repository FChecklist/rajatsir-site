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
import { capKey } from '../../src/shared/cap-key'
import { readLimited } from './body'

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/
export const LIMIT_START_PER_EMAIL_HOUR = 3
export const LIMIT_START_PER_IP_HOUR = 10
export const LIMIT_START_PER_EMAIL_DAY = 10 // audit B round 5: no more than 10 sign-in mails a day to one address, however many Turnstile tokens are solved
export const LIMIT_START_ALL_HOUR = 300
// S19 (1.4.2): code checks per IP per hour. Each code gives 5 tries, so this caps guesses from one address across many e-mails.
export const LIMIT_VERIFY_PER_IP_HOUR = 30
// 1.4.6 (audit P09-A4 F-A4-01): the confirm POST is limited per connection address. Over the limit it answers 429 and writes nothing to the log.
// Raised from 20 to 30 (audit P09-B5 m3): a shared mobile or office address has several people behind it.
export const LIMIT_LINK_POST_PER_IP_HOUR = 30

// Refused link attempts are logged only this many times an hour (all addresses together), so a flood cannot fill the log table.
export const LIMIT_LINK_LOG_PER_HOUR = 5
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
  // Size-capped: the body is read only up to 4,000 bytes (audit P09-B10: the sign-in start and code check had no cap).
  const text = await readLimited(request, 4_000)
  if (text === null) return null
  try {
    const j = JSON.parse(text) as unknown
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
  if (typeof b.website === 'string' && b.website.trim() !== '') return json(200, { ok: false, error: 'honeypot' }) // honeypot: no mail, no row; the page shows its generic 'Something went wrong' text
  const email = normEmail(b.email)
  if (!EMAIL.test(email)) return json(422, { ok: false, error: 'bad_email' })

  const ip = request.headers.get('CF-Connecting-IP') ?? '0.0.0.0'
  const ipHash = await hashIp(env, ip, new Date(now))
  // Bot check first: an unverified request must not spend anyone's sign-in quota.
  if (!(await verifyTurnstile(env, typeof b.turnstileToken === 'string' ? b.turnstileToken : '', ip))) {
    return json(403, { ok: false, error: 'bot_check_failed' })
  }
  // Limits count one mailbox once: gmail aliases (dots, +tags) share one key. Mail is still sent to the address written (audit P09-A8).
  const eh = (await hashSecret(env.AUTH_SECRET, 'link', 'rl', capKey(email))).slice(0, 24)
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
    'Option 2: open this sign-in link in the same browser you use for the booking page (a link opened on another device signs in that device only):',
    link,
    '',
    'For the link: open it, then press "Confirm sign-in" on the page that opens. Both expire in 15 minutes and work once.',
    'If you did not ask for this, ignore this e-mail: nothing happens.',
  ].join('\n')
  const result = await sendMail(env, email, `Your sign-in code: ${code}`, text, undefined, new Date(now))
  await log(env, now, email, 'issued:' + result, ipHash)
  if (result === 'failed' || result === 'not_configured') return json(502, { ok: false, error: 'mail_failed' })
  return json(200, { ok: true })
}

type Row = { code_hash: string; link_id: string; link_hash: string; expires_ms: number; tries: number; locked_until_ms: number; used_ms: number }

/**
 * Marks the sign-in as used, but ONLY if it is still unused: one conditional UPDATE, and we check how many rows it changed.
 * Two requests racing with the same code or link: the database lets exactly one of them change the row (audit P09-B3 M2).
 * Returns false for the request that lost the race.
 */
async function claimSignIn(env: Env, email: string, now: number, linkId?: string): Promise<boolean> {
  const r = linkId
    ? await env.DB.prepare('UPDATE email_login SET used_ms=?1 WHERE email=?2 AND used_ms=0 AND link_id=?3').bind(now, email, linkId).run()
    : await env.DB.prepare('UPDATE email_login SET used_ms=?1 WHERE email=?2 AND used_ms=0').bind(now, email).run()
  return (r?.meta?.changes ?? 0) === 1
}

/** Signs in: returns the session cookie, or null when another request already used this sign-in. */
async function signIn(env: Env, request: Request, email: string, now: number, linkId?: string): Promise<string | null> {
  if (!(await claimSignIn(env, email, now, linkId))) return null
  await log(env, now, email, 'success')
  return cookieHeader(await mintSession(env.AUTH_SECRET!, email, now), isSecure(request))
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
  if (!cookie) return wrong // another request used this code a moment earlier
  return json(200, { ok: true, email }, { 'Set-Cookie': cookie })
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// 1.4.6 (audit P09-B2 M2, P09-A2 M-05): the POST that signs in must come from this site, and must carry a value only this
// browser's confirm page knows (a cookie set by the GET page, read back from the form). A cross-site page cannot do either.
const NONCE_COOKIE = 'rs_link_nonce'
const NONCE_PATH = '/api/auth/link'
const nonceCookie = (value: string, secure: boolean, maxAge: number) =>
  `${NONCE_COOKIE}=${value}; Path=${NONCE_PATH}; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`
const cookieValue = (header: string | null, name: string): string => {
  const m = (header ?? '').split(/;\s*/).find((c) => c.startsWith(name + '='))
  return m ? m.slice(name.length + 1) : ''
}

/** True when the POST came from this site. Browsers send Sec-Fetch-Site and Origin; a cross-site form sends "cross-site" or another origin. */
function fromThisSite(request: Request): boolean {
  const fetchSite = request.headers.get('sec-fetch-site')
  const origin = request.headers.get('origin')
  // Something must say where the form came from. A request with neither header is refused (audit P09-B3 M1).
  if (!fetchSite && !origin) return false
  if (fetchSite && fetchSite !== 'same-origin') return false
  if (origin && origin !== new URL(request.url).origin) return false // also refuses Origin: null
  return true
}

/**
 * Is this link still usable? Read-only: it never marks the link as used (a mail scanner may open it).
 * Checks the link id and token against the stored hashes, that it is not used, expired or locked.
 */
async function linkUsable(env: Env, email: string, id: string, t: string, now: number): Promise<boolean> {
  const row = email ? await env.DB.prepare('SELECT * FROM email_login WHERE email=?1').bind(email).first<Row>() : null
  if (!row || row.used_ms || row.expires_ms < now || row.locked_until_ms > now || !safeEqual(id, row.link_id)) return false
  return safeEqual(await hashSecret(env.AUTH_SECRET!, 'link', email, t), row.link_hash)
}

/**
 * GET /api/auth/link?id&e&t&next : the page that opens from the sign-in link in the e-mail.
 * It does NOT sign anyone in and does NOT use the link (a mail scanner may open it first). It only reads the link.
 * A usable link gets the "Confirm sign-in" button; an expired or used link gets a plain message and no button.
 */
export async function handleLinkPage(request: Request, env: Env, now: number = Date.now()): Promise<Response> {
  await ensureSchema(env)
  const u = new URL(request.url)
  const next = NEXT.has(u.searchParams.get('next') ?? '') ? (u.searchParams.get('next') as string) : 'book'
  const email = normEmail(u.searchParams.get('e'))
  const id = u.searchParams.get('id') ?? ''
  const t = u.searchParams.get('t') ?? ''
  const usable = !!env.AUTH_SECRET && (await linkUsable(env, email, id, t, now))
  // Two tabs with the same link share one value, so the second tab does not break the first (audit P09-B3 m1).
  const existing = cookieValue(request.headers.get('cookie'), NONCE_COOKIE)
  const nonce = /^[0-9a-f]{32}$/.test(existing) ? existing : generateToken(16)
  const body = usable
    ? `<h1 style="font-size:1.4rem">Confirm your sign-in</h1>
<p>Press the button once to sign in to the booking page of Rajat Sir in this browser.</p>
<p>Signing in as <b>${esc(email)}</b>.</p>
<form method="post" action="/api/auth/link">${Object.entries({ id, e: email, t, next, n: nonce })
        .map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`)
        .join('')}<button type="submit" style="font-size:1.1rem;padding:.7rem 1.2rem">Confirm sign-in</button></form>`
    : `<h1 style="font-size:1.4rem">This sign-in link cannot be used</h1>
<p>It has expired, was already used, was replaced by a newer sign-in e-mail, or is locked after too many wrong codes. Go back to the booking page and ask for a new code or a new link.</p><p><a href="/#book">Back to the booking page</a></p>`
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>${usable ? 'Confirm your sign-in' : 'Sign-in link not usable'}</title></head>
<body style="font-family:sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5">
${body}
<p>If you did not ask for this, close this page. Nothing happens.</p>
</body></html>`
  const secure = new URL(request.url).protocol === 'https:'
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
    // This page is only a form: it may send the button press to this site and run nothing else.
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  })
  if (usable) headers.append('Set-Cookie', nonceCookie(nonce, secure, 900))
  return new Response(html, { status: 200, headers })
}

/** The answer for a visitor over the confirm limit: a plain page with the reason and a way back, not raw JSON (audit P09-B5 m-4). */
function limitedPage(): Response {
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Please wait</title><body style="font-family:sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5"><h1 style="font-size:1.4rem">Too many tries for now</h1><p>Please wait a while before you press the button again.</p><p><a href="/#book">Back to the booking page</a></p></body></html>',
    { status: 429, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '3600' } },
  )
}

/**
 * GET shows the page (handleLinkPage). POST (the button) signs the visitor in, once, and only from this site with the
 * confirm-page value. The values come from the form body on POST, so the sign-in token is not repeated in the address bar.
 */
export async function handleLink(request: Request, env: Env, now: number = Date.now()): Promise<Response> {
  if (request.method !== 'POST') return handleLinkPage(request, env, now)
  if (!env.AUTH_SECRET) return json(500, { ok: false, error: 'misconfigured' })
  await ensureSchema(env)
  const bodyText = await readLimited(request, 4_000) // the confirm form is small; a larger body is refused before it is read in full (audit P09-B9 m-2)
  if (bodyText === null) return json(413, { ok: false, error: 'too_large' })
  const form = new URLSearchParams(bodyText)
  const nonce = form.get('n') ?? ''
  const cookieNonce = cookieValue(request.headers.get('cookie'), NONCE_COOKIE)
  if (!fromThisSite(request) || !nonce || !safeEqual(nonce, cookieNonce)) {
    // Refused without touching the link: a cross-site page cannot sign anyone in.
    return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><body style="font-family:sans-serif;max-width:32rem;margin:3rem auto"><h1>This sign-in could not be confirmed</h1><p>Please open the sign-in link from your e-mail again, and press the button on that page. Your browser must allow cookies for this site for the button to work; if it does not, use the 6-digit code instead.</p></body></html>', {
      status: 403,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }
  // Limit first, before anything is written to the log (counter rows are one per address per hour).
  let ipHash: string
  try {
    ipHash = await hashIp(env, request.headers.get('CF-Connecting-IP') ?? '0.0.0.0', new Date(now))
  } catch {
    return json(500, { ok: false, error: 'misconfigured' })
  }
  // Per visitor address only. There is deliberately no all-address cap: one client could use it to lock out every visitor (audit P09-A6 MAJOR-1).
  if ((await hit(env, `link:ip:${ipHash}`, 3600, now)) > LIMIT_LINK_POST_PER_IP_HOUR) return limitedPage()
  const email = normEmail(form.get('e'))
  const id = form.get('id') ?? ''
  const t = form.get('t') ?? ''
  const next = NEXT.has(form.get('next') ?? '') ? form.get('next') : 'book'
  const fail = new Response(null, { status: 302, headers: { Location: '/?signin=failed#' + next, 'Cache-Control': 'no-store' } })
  if (!(await linkUsable(env, email, id, t, now))) {
    if ((await hit(env, 'link:log', 3600, now)) <= LIMIT_LINK_LOG_PER_HOUR) await log(env, now, email, 'link-wrong', ipHash)
    return fail
  }
  // The link is used here, atomically. A second request that raced with this one gets the "failed" answer.
  const cookie = await signIn(env, request, email, now, id)
  if (!cookie) return fail
  return new Response(null, {
    status: 302,
    headers: { Location: '/?signin=ok#' + next, 'Set-Cookie': cookie, 'Cache-Control': 'no-store' },
  })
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

// A signed, long-lived "this browser has verified this e-mail" cookie. HttpOnly, so page scripts cannot read it.
import { safeEqual } from './passcode'

export const COOKIE = 'rs_session'
export const SESSION_DAYS = 400 // the longest lifetime browsers accept; it is renewed at most once a day (see handleMe in auth.ts)
const DAY = 86_400_000
const enc = new TextEncoder()

const b64u = (s: string) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64u = (s: string) => atob(s.replace(/-/g, '+').replace(/_/g, '/'))

async function sign(secret: string, data: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode('session|' + data))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function mintSession(secret: string, email: string, now: number): Promise<string> {
  const payload = b64u(JSON.stringify({ e: email.toLowerCase(), i: now, x: now + SESSION_DAYS * DAY }))
  return `${payload}.${await sign(secret, payload)}`
}

export async function readSession(secret: string | undefined, cookieHeader: string | null, now: number): Promise<{ email: string; issuedMs: number } | null> {
  if (!secret || !cookieHeader) return null
  const m = cookieHeader.split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))
  if (!m) return null
  const [payload, sig] = m.slice(COOKIE.length + 1).split('.')
  if (!payload || !sig || !safeEqual(sig, await sign(secret, payload))) return null
  try {
    const p = JSON.parse(unb64u(payload)) as { e?: string; i?: number; x?: number }
    if (typeof p.e !== 'string' || typeof p.x !== 'number' || typeof p.i !== 'number' || p.x < now) return null
    return { email: p.e, issuedMs: p.i }
  } catch {
    return null
  }
}

export function cookieHeader(value: string, secure: boolean, maxAgeDays = SESSION_DAYS): string {
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeDays * 86400}${secure ? '; Secure' : ''}`
}
export const clearCookie = (secure: boolean) => `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`

/** True only when the request carries a valid session for exactly this e-mail address. */
export async function sessionMatches(secret: string | undefined, request: Request, email: string, now = Date.now()): Promise<boolean> {
  const s = await readSession(secret, request.headers.get('cookie'), now)
  return !!s && s.email === email.trim().toLowerCase()
}

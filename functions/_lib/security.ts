/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the bot check (Turnstile) and the hashing of connection addresses. 1.4.6: the Turnstile check gives up after 5 seconds (audit P09-B11 m2).
 */
import type { Env } from './env'

const enc = new TextEncoder()

async function hmacHex(key: string, data: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(data))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Salted, daily-rotating hash. The raw IP is never stored or logged. */
export async function hashIp(env: Env, ip: string, now: Date): Promise<string> {
  const secret = env.IP_SALT_SECRET
  if (!secret) throw new Error('IP_SALT_SECRET is not configured')
  const day = now.toISOString().slice(0, 10)
  const salt = await hmacHex(secret, 'salt:' + day)
  return (await hmacHex(salt, ip)).slice(0, 32)
}

export async function verifyTurnstile(env: Env, token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET || !token) return false
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token })
  if (ip) body.set('remoteip', ip)
  try {
    // Give up after 5 seconds: a slow bot check must not hold the sign-in request open (audit P09-B11 m2).
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000) })
    if (!r.ok) return false
    const j = (await r.json()) as { success?: boolean }
    return j.success === true
  } catch {
    return false
  }
}

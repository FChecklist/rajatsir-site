// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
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
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(20_000) }) // long enough that a slow connection is not mistaken for a failed check
    if (!r.ok) return false
    const j = (await r.json()) as { success?: boolean }
    return j.success === true
  } catch {
    return false
  }
}

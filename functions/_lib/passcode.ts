// The one place that makes, hashes and checks 6-digit passcodes (and the sign-in link token that goes with them).
// Policy, not entropy, gives the security: a passcode belongs to ONE e-mail and ONE purpose, expires,
// works once, locks after 5 wrong tries, and only an HMAC of it is ever stored.
const enc = new TextEncoder()

export const CODE_TTL_MS = 15 * 60 * 1000
export const MAX_TRIES = 5
export const LOCK_MS = 15 * 60 * 1000

/** Exactly 6 digits, uniformly random (rejection sampling: no modulo bias). */
export function generateCode(): string {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0xffffffff / 1_000_000) * 1_000_000
  for (;;) {
    crypto.getRandomValues(buf)
    if (buf[0]! < limit) return String(buf[0]! % 1_000_000).padStart(6, '0')
  }
}

export function generateToken(bytes = 24): string {
  const b = crypto.getRandomValues(new Uint8Array(bytes))
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export const isCodeShape = (s: unknown): s is string => typeof s === 'string' && /^\d{6}$/.test(s)

async function hmacHex(key: string, data: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', k, enc.encode(data))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** HMAC-SHA256(pepper, purpose | subject | secret). Purpose and subject are bound in, so a code cannot be replayed elsewhere. */
export const hashSecret = (pepper: string, purpose: 'code' | 'link', subject: string, secret: string) =>
  hmacHex(pepper, `${purpose}|${subject}|${secret}`)

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a)
  const y = enc.encode(b)
  let diff = x.length ^ y.length
  const n = Math.max(x.length, y.length)
  for (let i = 0; i < n; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

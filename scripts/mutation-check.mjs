// Seen-to-fail check: break the behaviour on purpose, confirm the tests catch it, revert.
// Usage: node scripts/mutation-check.mjs   (refuses to run if a touched file has uncommitted changes; each is restored with git checkout afterwards)
import { readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const MUTATIONS = [
  ['rate limit disabled', 'functions/_lib/enquiry.ts', 'if (perIp > LIMIT_PER_IP_PER_HOUR || perForm > LIMIT_PER_FORM_PER_HOUR) {', 'if (false) {'],
  ['Turnstile always passes', 'functions/_lib/security.ts', 'if (!env.TURNSTILE_SECRET || !token) return false', 'return true'],
  ['raw IP stored instead of hash', 'functions/_lib/enquiry.ts', 'ipHash = await hashIp(env, ip, now)', 'ipHash = ip'],
  ['honeypot ignored', 'functions/_lib/enquiry.ts', "if (typeof raw.website === 'string' && raw.website.trim() !== '') return json(200, { ok: true })", ''],
  ['consent not required', 'src/shared/enquiry.ts', 'if (!v.consent) e.consent', 'if (false) e.consent'],
  ['owner retention job deletes on a dry run', 'functions/api/_retention.js', 'if (!apply) {', 'if (false) {'],
  ['subject newlines not stripped', 'functions/_lib/mail.ts', "const oneLine = (s: string) => s.replace(/[\\r\\n]+/g, ' ').slice(0, 120)", 'const oneLine = (s: string) => s'],
  ['mail sent as HTML', 'functions/_lib/mail.ts', 'subject: subj,', 'subject: subj, html: text,'],
  ['past appointment dates accepted', 'src/shared/enquiry.ts', 'else if (d.getTime() < t)', 'else if (false)'],
  ['enquiry accepts an unverified e-mail', 'functions/_lib/enquiry.ts', 'if (!(await sessionMatches(env.AUTH_SECRET, request, v.email, now.getTime())))', 'if (false)'],
  ['sign-in code never expires', 'functions/_lib/auth.ts', 'if (!row || row.used_ms || row.expires_ms < now) return wrong', 'if (!row || row.used_ms) return wrong'],
  ['sign-in code can be replayed', 'functions/_lib/auth.ts', 'if (!row || row.used_ms || row.expires_ms < now) return wrong', 'if (!row || row.expires_ms < now) return wrong'],
  ['no lockout after 5 wrong tries', 'functions/_lib/auth.ts', 'const lock = attempts >= MAX_TRIES ? now + LOCK_MS : 0', 'const lock = 0'],
  ['sign-in link can be reused', 'functions/_lib/auth.ts', 'if (!row || row.used_ms || row.expires_ms < now || row.locked_until_ms > now', 'if (!row || row.expires_ms < now || row.locked_until_ms > now'],
  ['sign-in link redirects anywhere', 'functions/_lib/auth.ts', "const next = NEXT.has(form.get('next') ?? '') ? form.get('next') : 'book'", "const next = form.get('next') ?? 'book'"],
  ['cookie signature not checked', 'functions/_lib/session.ts', '!safeEqual(sig, await sign(secret, payload))', 'false'],
  ['cookie expiry ignored', 'functions/_lib/session.ts', '|| p.x < now) return null', ') return null'],
  ['code hash not bound to e-mail or purpose', 'functions/_lib/passcode.ts', '`${purpose}|${subject}|${secret}`', 'secret'],
  ['IP salt never rotates', 'functions/_lib/security.ts', 'const day = now.toISOString().slice(0, 10)', "const day = 'fixed'"],
]

// The restore step is `git checkout`, which would discard uncommitted edits. So the check refuses to start if any file it edits is dirty.
const touched = [...new Set(MUTATIONS.map((m) => m[1]))]
const dirty = spawnSync('git', ['status', '--porcelain', '--', ...touched], { encoding: 'utf8' }).stdout.trim()
if (dirty) { console.error('refusing to run: uncommitted changes in files this check edits:\n' + dirty); process.exit(3) }

const bun = process.env.BUN ?? 'bun'
let caught = 0
for (const [name, path, from, to] of MUTATIONS) {
  const src = readFileSync(path, 'utf8')
  if (!src.includes(from)) { console.error('pattern not found for:', name); process.exit(2) }
  writeFileSync(path, src.replace(from, to))
  let out = ''
  let status = 0
  try {
    const r = spawnSync(bun, ['test', 'tests/validate.test.ts', 'tests/enquiry.test.ts', 'tests/auth.test.ts'], { encoding: 'utf8', shell: true })
    out = (r.stdout ?? '') + (r.stderr ?? '')
    status = r.status ?? 1
  } finally {
    spawnSync('git', ['checkout', '--', path])
  }
  const fails = out.split('\n').filter((l) => l.startsWith('(fail)')).map((l) => l.replace(/ \[[\d.]+ms\]/, ''))
  const real = status !== 0 && fails.length > 0 // an assertion failed, not a crash or a missing bun
  console.log((real ? 'CAUGHT ' : 'MISSED ') + name + (fails.length ? `  <- ${fails.length} failing: ${fails[0]}` : `  (exit ${status}; ${out.slice(0, 120).replace(/\n/g, ' ')})`))
  if (real) caught++
}
console.log(`${caught}/${MUTATIONS.length} mutations caught`)
process.exit(caught === MUTATIONS.length ? 0 : 1)

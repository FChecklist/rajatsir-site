// Seen-to-fail check for the call booking rules (v1.1.0): break each rule on purpose, confirm tests/booking.test.ts fails, restore.
// Usage: node scripts/mutation-check-booking.mjs   (touched files must be committed; they are restored with git checkout)
import { readFileSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const B = 'src/shared/booking.ts'
const H = 'functions/_lib/booking.ts'
const MUTATIONS = [
  ['window is 30 dates, not 31', B, 'export const WINDOW_DAYS = 31', 'export const WINDOW_DAYS = 30'],
  ['window is 32 dates', B, 'export const WINDOW_DAYS = 31', 'export const WINDOW_DAYS = 32'],
  ['first date is today+30', B, 'export const FIRST_OFFSET_DAYS = 31', 'export const FIRST_OFFSET_DAYS = 30'],
  ['first date is today+32', B, 'export const FIRST_OFFSET_DAYS = 31', 'export const FIRST_OFFSET_DAYS = 32'],
  ['first date is today', B, 'export const FIRST_OFFSET_DAYS = 31', 'export const FIRST_OFFSET_DAYS = 0'],
  ['India time ignored (UTC used)', B, 'export const IST_OFFSET_MIN = 330', 'export const IST_OFFSET_MIN = 0'],
  ['other slots become available', B, "s.key === OPEN_SLOT && !bookedKeys.includes(s.key)", '!bookedKeys.includes(s.key)'],
  ['booked 11:00 still shown available', B, "s.key === OPEN_SLOT && !bookedKeys.includes(s.key) ?", "s.key === OPEN_SLOT ?"],
  ['any slot accepted by the checker', B, 'if (v.slot !== OPEN_SLOT) e.slot', 'if (false) e.slot'],
  ['dates outside the window accepted', B, "if (!inWindow(v.date, now)) e.date", 'if (false) e.date'],
  ['mobile not checked', B, 'if (!normaliseMobile(v.mobile)) e.mobile', 'if (false) e.mobile'],
  ['e-mail not checked', B, 'if (!EMAIL.test(v.email)) e.email', 'if (false) e.email'],
  // 'server stores v.slot instead of OPEN_SLOT' is an equivalent mutant (validation already forces slot === 11:00), so it is not listed.
  ['rate limit disabled', H, 'if (perIp > BOOKINGS_PER_IP_PER_HOUR || perDay > BOOKINGS_PER_DAY_GLOBAL) {', 'if (false) {'],
  ['raw IP stored instead of hash', H, 'ipHash = await hashIp(env, ip, now)', 'ipHash = ip'],
  ['double booking reported as a server error', H, "if (/UNIQUE|constraint/i.test(String((e as Error)?.message ?? e))) return json(409, { ok: false, error: 'slot_taken' })", ''],
  ['honeypot ignored', H, "if (typeof raw.website === 'string' && raw.website.trim() !== '') return json(200, { ok: true })", ''],
  ['no unique key on date+slot (migration)', 'migrations/0006_call_bookings.sql', '  UNIQUE (slot_date, slot_time)\n', '  CHECK (1)\n'],
]

const bun = process.env.BUN ?? 'bun'
let caught = 0
for (const [name, path, from, to] of MUTATIONS) {
  const raw = readFileSync(path, 'utf8')
  const crlf = raw.includes('\r\n')
  const f = crlf ? from.replace(/\n/g, '\r\n') : from
  const t = crlf ? to.replace(/\n/g, '\r\n') : to
  if (!raw.includes(f)) { console.error('pattern not found for:', name); process.exit(2) }
  writeFileSync(path, raw.replace(f, t))
  let out = ''
  let status = 0
  try {
    // The unique-key mutation lives in the migration; the schema test also compares it with the Function's own copy.
    const r = spawnSync(bun, ['test', 'tests/booking.test.ts'], { encoding: 'utf8', shell: true })
    out = (r.stdout ?? '') + (r.stderr ?? '')
    status = r.status ?? 1
  } finally {
    spawnSync('git', ['checkout', '--', path])
  }
  const fails = out.split('\n').filter((l) => l.startsWith('(fail)')).map((l) => l.replace(/ \[[\d.]+ms\]/, ''))
  const real = status !== 0 && fails.length > 0
  console.log((real ? 'CAUGHT ' : 'MISSED ') + name + (fails.length ? `  <- ${fails.length} failing: ${fails[0]}` : `  (exit ${status}; ${out.slice(0, 120).replace(/\n/g, ' ')})`))
  if (real) caught++
}
console.log(`${caught}/${MUTATIONS.length} mutations caught`)
process.exit(caught === MUTATIONS.length ? 0 : 1)

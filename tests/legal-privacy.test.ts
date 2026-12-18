/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the Privacy Notice must name every table and column the site's database can hold (audit P09-B5 M2, M3, P09-A5 m-3).
 * The list of tables and columns is read from the migration files and from functions/_lib/schema.ts (not typed by hand), so a new column
 * fails this test until the notice names it or it is put on the allowlist below with a one-line reason.
 */
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { SCHEMA_SQL } from '../functions/_lib/schema'
import { CONTACT } from '../src/content/site'

const read = (f: string) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

/** Column -> the plain words the notice uses for it (matched in lower case). Keys are "table.column". */
const PHRASE: Record<string, string> = {
  'payment.id': 'payment number', 'payment.txn_id': 'transaction reference', 'payment.rzp_order_id': 'razorpay order id', 'payment.rzp_payment_id': 'razorpay payment id',
  'payment.amount_minor': 'amount', 'payment.currency': 'currency', 'payment.plan': 'plan', 'payment.startups': 'number of startups', 'payment.org': 'organisation',
  'payment.payer_name': 'payer name', 'payment.payer_email': 'payer e-mail', 'payment.payer_phone': 'payer phone', 'payment.status': 'status', 'payment.method': 'payment method',
  'payment.bank': 'bank', 'payment.card_network': 'card network', 'payment.card_type': 'card type', 'payment.rrn': 'bank reference number', 'payment.fee_minor': 'fee',
  'payment.tax_minor': 'tax', 'payment.created_ms': 'created', 'payment.paid_ms': 'paid', 'payment.updated_ms': 'last updated', 'payment.mailed_ms': 'buyer and owner mails',
  'payment.owner_mailed_ms': 'buyer and owner mails',
  'payment_attempt.rzp_payment_id': 'razorpay payment id', 'payment_attempt.payment_id': 'payment number', 'payment_attempt.rzp_order_id': 'razorpay order id',
  'payment_attempt.txn_id': 'transaction reference', 'payment_attempt.status': 'status', 'payment_attempt.currency': 'currency', 'payment_attempt.amount_minor': 'amount',
  'payment_attempt.method': 'payment method', 'payment_attempt.bank': 'bank', 'payment_attempt.card_network': 'card network', 'payment_attempt.card_type': 'card type',
  'payment_attempt.card_last4': 'last four digits', 'payment_attempt.vpa_masked': 'masked upi handle', 'payment_attempt.rrn': 'bank reference number',
  'payment_attempt.error_code': 'error code', 'payment_attempt.error_description': 'error description', 'payment_attempt.error_reason': 'error reason',
  'payment_attempt.fee_minor': 'fee', 'payment_attempt.tax_minor': 'tax', 'payment_attempt.authorized_ms': 'authorised', 'payment_attempt.captured_ms': 'captured',
  'payment_attempt.failed_ms': 'failed', 'payment_attempt.event_ms': 'of the event', 'payment_attempt.created_ms': 'created', 'payment_attempt.updated_ms': 'last updated',
  'payment_refund.rzp_refund_id': 'refund id', 'payment_refund.rzp_payment_id': 'razorpay payment id', 'payment_refund.payment_id': 'payment number',
  'payment_refund.txn_id': 'transaction reference', 'payment_refund.currency': 'currency', 'payment_refund.amount_minor': 'amount', 'payment_refund.status': 'status',
  'payment_refund.created_ms': 'created', 'payment_refund.updated_ms': 'last updated',
  'event_seen.rzp_event_id': 'event id', 'event_seen.event': 'event name', 'event_seen.seen_ms': 'time seen',
  'ledger_state.k': 'monthly summary record', 'ledger_state.v': 'monthly summary record',
  'webhook_log.id': 'log number', 'webhook_log.at_ms': 'time of the call', 'webhook_log.rzp_event_id': 'event id', 'webhook_log.event': 'event name',
  'webhook_log.signature_ok': 'signature check result', 'webhook_log.outcome': 'outcome', 'webhook_log.status': 'status code', 'webhook_log.rzp_order_id': 'razorpay order id',
  'webhook_log.rzp_payment_id': 'razorpay payment id', 'webhook_log.payment_id': 'payment number',
  'consent_record.payment_id': 'payment number', 'consent_record.box': 'agreed box', 'consent_record.version': 'version of the wording', 'consent_record.text_sha256': 'text fingerprint',
  'consent_record.text': 'the text you agreed to', 'consent_record.accepted_ms': 'time you agreed',
  'checkout_hit.who': 'keyed hash of your connection address', 'checkout_hit.hour': 'the hour', 'checkout_hit.n': 'count of bookings started',
  'enquiries.id': 'enquiry number', 'enquiries.kind': 'kind of request', 'enquiries.name': 'name', 'enquiries.email': 'verified e-mail address', 'enquiries.phone': 'phone',
  'enquiries.institute': 'institute', 'enquiries.role': 'role', 'enquiries.message': 'message', 'enquiries.preferred_date': 'optional date', 'enquiries.preferred_slot': 'time of day',
  'enquiries.mode': 'mode of meeting', 'enquiries.consent_at': 'consent time', 'enquiries.ip_hash': 'connection address', 'enquiries.created_at': 'time the request was received',
  'enquiries.email_status': 'whether the confirmation e-mail was sent', 'enquiries.adult_confirmed_at': '18 or older',
  'rate_hits.bucket': 'bucket name', 'rate_hits.window_start': 'time window', 'rate_hits.hits': 'count of recent tries',
  'outbox_emails.id': 'outbox number', 'outbox_emails.to_addr': 'the address the test mail was sent to', 'outbox_emails.subject': 'test mail subject',
  'outbox_emails.body': 'test mail text', 'outbox_emails.created_at': 'time created',
  'email_login.email': 'e-mail address', 'email_login.code_hash': 'keyed hash of the 6-digit code', 'email_login.link_id': 'link id', 'email_login.link_hash': 'keyed hash of the sign-in link',
  'email_login.created_ms': 'time the code was sent', 'email_login.expires_ms': 'time the code expires', 'email_login.tries': 'number of wrong tries',
  'email_login.locked_until_ms': 'time any lock ends', 'email_login.used_ms': 'time it was used',
  'email_login_log.id': 'log number', 'email_login_log.at_ms': 'time of each sign-in event', 'email_login_log.email_hash': 'keyed hash of your e-mail address',
  'email_login_log.event': 'event label', 'email_login_log.ip_hash': 'keyed hash of your connection address',
  'call_bookings.id': 'your booking number', 'call_bookings.slot_date': 'day and time you picked', 'call_bookings.slot_time': 'day and time you picked',
  'call_bookings.name': 'your name', 'call_bookings.mobile': 'mobile number', 'call_bookings.email': 'e-mail address', 'call_bookings.purpose': 'project line',
  'call_bookings.ip_hash': 'connection address', 'call_bookings.created_at': 'time the server received your request', 'call_bookings.adult_confirmed_at': '18 or older',
}

/** Columns that need no sentence in the notice. Each entry needs a one-line reason. Empty: every column is named. */
const ALLOWLIST: Record<string, string> = {}

/** Reads table -> columns from CREATE TABLE statements (balanced brackets, comments removed). */
function tablesIn(sql: string): Record<string, string[]> {
  const clean = sql.replace(/--[^\n]*/g, '')
  const out: Record<string, string[]> = {}
  const re = /CREATE TABLE IF NOT EXISTS (\w+)\s*\(/g
  let m: RegExpExecArray | null
  while ((m = re.exec(clean))) {
    let depth = 1
    let i = re.lastIndex
    let body = ''
    while (depth > 0 && i < clean.length) {
      const ch = clean[i++]!
      if (ch === '(') depth++
      else if (ch === ')') depth--
      if (depth > 0) body += ch
    }
    const parts: string[] = []
    let d = 0
    let cur = ''
    for (const ch of body) {
      if (ch === '(') d++
      if (ch === ')') d--
      if (ch === ',' && d === 0) {
        parts.push(cur)
        cur = ''
      } else cur += ch
    }
    parts.push(cur)
    out[m[1]!] = parts
      .map((p) => p.trim())
      .filter((p) => p && !/^(PRIMARY|UNIQUE|FOREIGN|CHECK|CONSTRAINT)\b/i.test(p))
      .map((p) => p.split(/\s+/)[0]!)
  }
  return out
}

function allColumns(): Record<string, string[]> {
  const migrations = ['0001_ledger_c.sql', '0002_confirmation_mail_claim.sql', '0003_consent_and_limits.sql', '0004_enquiries.sql', '0005_email_login.sql', '0006_call_bookings.sql']
    .map((f) => read('migrations/' + f))
    .join('\n')
  const cols = tablesIn(migrations + '\n' + SCHEMA_SQL.join(';\n'))
  // Columns added later by ALTER TABLE, in the migrations and in the runtime column check (functions/_lib/schema.ts).
  for (const src of [migrations, read('functions/_lib/schema.ts')]) {
    for (const a of src.matchAll(/ALTER TABLE (\w+) ADD COLUMN (\w+)/g)) {
      if (!cols[a[1]!]!.includes(a[2]!)) cols[a[1]!]!.push(a[2]!)
    }
  }
  return cols
}

describe('1.4.6 B5-M2/M3: the Privacy Notice names every table and column the database can hold', () => {
  const notice = read('legal/privacy.frag.html').toLowerCase()
  const cols = allColumns()

  test('the parser finds all 14 tables (so the list below is complete)', () => {
    expect(Object.keys(cols).sort()).toEqual(
      ['call_bookings', 'checkout_hit', 'consent_record', 'email_login', 'email_login_log', 'enquiries', 'event_seen', 'ledger_state', 'outbox_emails', 'payment', 'payment_attempt', 'payment_refund', 'rate_hits', 'webhook_log'],
    )
  })
  test('every column has its named phrase in the notice, or is on the allowlist with a reason', () => {
    const missing: string[] = []
    const absent: string[] = []
    for (const [t, list] of Object.entries(cols)) {
      for (const c of list) {
        const key = `${t}.${c}`
        if (ALLOWLIST[key]) continue
        const phrase = PHRASE[key]
        if (!phrase) missing.push(key)
        else if (!notice.includes(phrase)) absent.push(`${key} (${phrase})`)
      }
    }
    expect(missing).toEqual([])
    expect(absent).toEqual([])
  })
  test('the notice says no online payment is taken today, and names the payer fields only as records from before payments were closed', () => {
    expect(notice).toContain('no online payment is taken on this site today')
    expect(notice).toContain('from before payments were closed')
  })
  test('the notice states the 18-or-older confirmation for bookings and enquiries from release 1.4.6 on only', () => {
    expect(notice).toContain('made from release 1.4.6 on store the 18-or-older confirmation')
    expect(notice).toContain('made before release 1.4.6 hold no confirmation')
  })
  test('the notice uses the current contact details (privacy contact unchanged in this release)', () => {
    expect(notice).toContain(CONTACT.email.toLowerCase())
  })
})

describe('1.4.6 A4 minors: the home steps and llms.txt name the e-mail check and the tick', () => {
  test('the home page "Book" steps include the verification and the 18-or-older tick', () => {
    const home = read('src/pages/HomeSimple.tsx')
    expect(home).toContain('Verify your e-mail with the 6-digit code or the sign-in link.')
    expect(home).toContain('I confirm I am 18 or older')
  })
  test('llms.txt says the e-mail check and the tick come before the request is sent', () => {
    const llms = read('public/llms.txt')
    expect(llms).toContain('verifies the e-mail address')
    expect(llms).toContain('I confirm I am 18 or older')
  })
})

// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
// What this website removes, and the job that does it (data audit item 7, 14 Oct 2026). NOT SWITCHED ON: nothing calls it on a schedule, and even when called it only
// COUNTS (dry run) unless the request says apply=1 AND the secret RETENTION_LIVE is "1".
// NOTE (14 Dec 2026): the site takes no payment now; these rules describe rows from earlier payments (owner item B-31).
// RULE: billing data is never removed. A booking that has a payment attempt, a Razorpay payment id or a paid status is part of ledger C and is kept for audit and tax
// reasons, with its attempts, refunds, consent rows and the Razorpay message log. This job does not touch them, and the tests prove it.
// What it removes (the published Privacy Notice says no automatic deletion runs; see src/content/legal.ts):
//   - a booking that was started and never paid (status created or void) and never had any payment attempt: 30 days, then the booking and its consent rows are deleted
//   - (v1.4.0, RS-5) a 1st-discussion booking (table call_bookings: name, mobile, e-mail, project line): 365 days after the day of the call, then the row is deleted (BOSS ruling 2 Dec 2026; the owner may change the number)
//   - the list of already-handled Razorpay event ids (event_seen, a duplicate filter) after 90 days, and the booking-form rate counters (checkout_hit) after 2 days
export const RETENTION = { unpaid_booking_days: 30, seen_event_days: 90, counter_days: 2, call_booking_days: 365, signin_code_days: 30, login_log_days: 90 };
const DAY = 86400_000;
const UNPAID = "status IN ('created','void') AND rzp_payment_id IS NULL AND created_ms<? AND id NOT IN (SELECT payment_id FROM payment_attempt WHERE payment_id IS NOT NULL) AND id NOT IN (SELECT payment_id FROM payment_refund WHERE payment_id IS NOT NULL)";

// The call_bookings table is created by the booking function on first use (functions/_lib/schema.ts); before that first use it does not exist and there is nothing to delete.

export async function runRetention(env, { apply = false, now = Date.now() } = {}) {
  // College enquiries: 18 months after they were sent (the same cut-off the old automatic purge used). Only this owner job deletes them.
  const enqCut = new Date(now); enqCut.setUTCMonth(enqCut.getUTCMonth() - 18); const cutEnq = enqCut.toISOString();
  const db = env.DB, R = RETENTION, cutB = now - R.unpaid_booking_days * DAY, cutE = now - R.seen_event_days * DAY, hourC = Math.floor((now - R.counter_days * DAY) / 3600_000), cutCall = new Date(now - R.call_booking_days * DAY).toISOString().slice(0, 10); // slot_date is YYYY-MM-DD (India date of the call)
  // Sign-in records (owner decision, 10 Dec 2026): codes and links after 30 days, the sign-in log after 90, the rate counters after 2 days.
  const cutCode = now - R.signin_code_days * DAY, cutLog = now - R.login_log_days * DAY, cutRate = Math.floor(now / 1000) - R.counter_days * 86400;
  // A table that is not in this database is skipped and named in the answer; the other tables are still cleaned.
  const skipped = new Set();
  const noTable = async (f) => { try { return await f(); } catch (e) { const m = /no such table: (?:main\.)?([A-Za-z0-9_]+)/i.exec(String(e?.message ?? e)); if (!m) throw e; skipped.add(m[1]); return 0; } };
  const done = (out) => (skipped.size ? { ...out, tables_skipped: [...skipped].sort() } : out);
  const n = async (sql, ...a) => (await db.prepare(sql).bind(...a).first())?.n ?? 0, del = async (sql, ...a) => (await db.prepare(sql).bind(...a).run())?.meta?.changes ?? 0;
  if (!apply) return done({
    unpaid_bookings_deleted: await noTable(() => n(`SELECT COUNT(*) AS n FROM payment WHERE ${UNPAID}`, cutB)),
    consent_rows_deleted: await noTable(() => n(`SELECT COUNT(*) AS n FROM consent_record WHERE payment_id IN (SELECT id FROM payment WHERE ${UNPAID})`, cutB)),
    seen_events_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM event_seen WHERE seen_ms<?", cutE)),
    counters_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM checkout_hit WHERE hour<?", hourC)),
    call_bookings_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM call_bookings WHERE slot_date<?", cutCall)),
    enquiries_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM enquiries WHERE created_at<?", cutEnq)),
    signin_codes_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM email_login WHERE created_ms<?", cutCode)),
    login_log_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM email_login_log WHERE at_ms<?", cutLog)),
    rate_counters_deleted: await noTable(() => n("SELECT COUNT(*) AS n FROM rate_hits WHERE window_start<?", cutRate)),
  });
  const consent_rows_deleted = await noTable(() => del(`DELETE FROM consent_record WHERE payment_id IN (SELECT id FROM payment WHERE ${UNPAID})`, cutB));
  const result = {
    unpaid_bookings_deleted: await noTable(() => del(`DELETE FROM payment WHERE ${UNPAID}`, cutB)), consent_rows_deleted,
    seen_events_deleted: await noTable(() => del("DELETE FROM event_seen WHERE seen_ms<?", cutE)), counters_deleted: await noTable(() => del("DELETE FROM checkout_hit WHERE hour<?", hourC)),
    call_bookings_deleted: await noTable(() => del("DELETE FROM call_bookings WHERE slot_date<?", cutCall)),
    enquiries_deleted: await noTable(() => del("DELETE FROM enquiries WHERE created_at<?", cutEnq)),
    signin_codes_deleted: await noTable(() => del("DELETE FROM email_login WHERE created_ms<?", cutCode)),
    login_log_deleted: await noTable(() => del("DELETE FROM email_login_log WHERE at_ms<?", cutLog)),
    rate_counters_deleted: await noTable(() => del("DELETE FROM rate_hits WHERE window_start<?", cutRate)),
  };
  return done(result);
}

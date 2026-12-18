/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the 365-day and 30-day deletion job. 1.4.6 (audit P09-A1, F04): a table that does not exist in the database is skipped and
 * named in the answer (tables_skipped), instead of stopping the whole job. Every other table is still cleaned.
 */
// What this website removes, and the job that does it (data audit item 7, 14 Oct 2026). NOT SWITCHED ON: nothing calls it on a schedule, and even when called it only
// COUNTS (dry run) unless the request says apply=1 AND the secret RETENTION_LIVE is "1".
// NOTE (14 Dec 2026): the site takes no payment now; these rules describe rows from earlier payments (owner item B-31).
// RULE: paid and attempted payments are never removed by this job. A payment record that has a payment attempt, a Razorpay payment id or a paid status is part of ledger C and is kept for audit and tax
// reasons, with its attempts, refunds, consent rows and the Razorpay message log. This job does not touch them, and the tests prove it.
// What it removes (stated in the Privacy Notice, legal/privacy.frag.html). This is the 1.4.6 state: it covers the tables listed in the notice; the job is not scheduled and needs RETENTION_LIVE = "1" to delete anything.
//   - an unpaid payment (status created or void) with no payment attempt or refund: 30 days, then the payment and its consent rows are deleted (paid and attempted payments are kept)
//   - (v1.4.0, RS-5) a 1st-discussion booking (table call_bookings: name, mobile, e-mail, project line): 365 days after the day of the call, then the row is deleted (BOSS ruling 2 Dec 2026; the owner may change the number)
//   - the list of already-handled Razorpay event ids (event_seen, a duplicate filter) after 90 days, and the booking-form rate counters (checkout_hit) after 2 days
export const RETENTION = { unpaid_booking_days: 30, seen_event_days: 90, counter_days: 2, call_booking_days: 365, signin_code_days: 30, login_log_days: 90 };
const DAY = 86400_000;
const UNPAID = "status IN ('created','void') AND rzp_payment_id IS NULL AND created_ms<? AND id NOT IN (SELECT payment_id FROM payment_attempt WHERE payment_id IS NOT NULL) AND id NOT IN (SELECT payment_id FROM payment_refund WHERE payment_id IS NOT NULL)";

// A table can be missing (the booking tables are created by the booking function on first use; the payment and counter tables are from earlier
// releases). A missing table means there is nothing to delete there, so we skip it and remember its name for the owner. Any other error still stops the job.
// The name comes from the database error text ("no such table: payment"), so the answer names the table that really is missing.
const MISSING = /no such table:?\s*([A-Za-z0-9_]+)/i;
function guard(skipped) {
  return async (f) => {
    try { return await f(); }
    catch (e) {
      const m = MISSING.exec(String(e?.message ?? e));
      if (!m) throw e;
      if (!skipped.includes(m[1])) skipped.push(m[1]);
      return 0;
    }
  };
}

export async function runRetention(env, { apply = false, now = Date.now() } = {}) {
  // College enquiries: 18 months after they were sent (the same cut-off the old automatic purge used). Only this owner job deletes them.
  const enqCut = new Date(now); enqCut.setUTCMonth(enqCut.getUTCMonth() - 18); const cutEnq = enqCut.toISOString();
  const db = env.DB, R = RETENTION, cutB = now - R.unpaid_booking_days * DAY, cutE = now - R.seen_event_days * DAY, hourC = Math.floor((now - R.counter_days * DAY) / 3600_000), cutCall = new Date(now - R.call_booking_days * DAY).toISOString().slice(0, 10); // slot_date is YYYY-MM-DD (India date of the call)
  // Sign-in records (owner decision, 10 Dec 2026): codes and links after 30 days, the sign-in log after 90, the rate counters after 2 days.
  const cutCode = now - R.signin_code_days * DAY, cutLog = now - R.login_log_days * DAY, cutRate = Math.floor(now / 1000) - R.counter_days * 86400;
  const n = async (sql, ...a) => (await db.prepare(sql).bind(...a).first())?.n ?? 0, del = async (sql, ...a) => (await db.prepare(sql).bind(...a).run())?.meta?.changes ?? 0;
  // Every table is checked on its own, so one missing table never blocks the others.
  const skipped = [], g = guard(skipped);
  if (!apply) {
    const counts = {
      unpaid_bookings_deleted: await g(() => n(`SELECT COUNT(*) AS n FROM payment WHERE ${UNPAID}`, cutB)),
      consent_rows_deleted: await g(() => n(`SELECT COUNT(*) AS n FROM consent_record WHERE payment_id IN (SELECT id FROM payment WHERE ${UNPAID})`, cutB)),
      seen_events_deleted: await g(() => n("SELECT COUNT(*) AS n FROM event_seen WHERE seen_ms<?", cutE)),
      counters_deleted: await g(() => n("SELECT COUNT(*) AS n FROM checkout_hit WHERE hour<?", hourC)),
      call_bookings_deleted: await g(() => n("SELECT COUNT(*) AS n FROM call_bookings WHERE slot_date<?", cutCall)),
      enquiries_deleted: await g(() => n("SELECT COUNT(*) AS n FROM enquiries WHERE created_at<?", cutEnq)),
      signin_codes_deleted: await g(() => n("SELECT COUNT(*) AS n FROM email_login WHERE created_ms<?", cutCode)),
      login_log_deleted: await g(() => n("SELECT COUNT(*) AS n FROM email_login_log WHERE at_ms<?", cutLog)),
      rate_counters_deleted: await g(() => n("SELECT COUNT(*) AS n FROM rate_hits WHERE window_start<?", cutRate)),
    };
    return { ...counts, tables_skipped: skipped };
  }
  const consent_rows_deleted = await g(() => del(`DELETE FROM consent_record WHERE payment_id IN (SELECT id FROM payment WHERE ${UNPAID})`, cutB));
  const counts = {
    unpaid_bookings_deleted: await g(() => del(`DELETE FROM payment WHERE ${UNPAID}`, cutB)), consent_rows_deleted,
    seen_events_deleted: await g(() => del("DELETE FROM event_seen WHERE seen_ms<?", cutE)), counters_deleted: await g(() => del("DELETE FROM checkout_hit WHERE hour<?", hourC)),
    call_bookings_deleted: await g(() => del("DELETE FROM call_bookings WHERE slot_date<?", cutCall)),
    enquiries_deleted: await g(() => del("DELETE FROM enquiries WHERE created_at<?", cutEnq)),
    signin_codes_deleted: await g(() => del("DELETE FROM email_login WHERE created_ms<?", cutCode)),
    login_log_deleted: await g(() => del("DELETE FROM email_login_log WHERE at_ms<?", cutLog)),
    rate_counters_deleted: await g(() => del("DELETE FROM rate_hits WHERE window_start<?", cutRate)),
  };
  return { ...counts, tables_skipped: skipped };
}

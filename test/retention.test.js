/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: tests for the retention job. 1.4.6 (audit F04): a missing table is skipped and named; the other tables are still cleaned.
 */
// Retention of the Coach website's personal data (data audit item 7). Billing data is never removed: only a booking that was started and never paid
// (and never had a payment attempt) goes after 30 days, plus two scratch tables. Nothing happens unless it is switched on. Run: bun test
import { afterEach, beforeEach, describe, expect, setSystemTime, test } from "bun:test";
import { readFileSync } from "node:fs";
import { makeD1 } from "./d1-sqlite.js";
import { runRetention, RETENTION } from "../functions/api/_retention.js";
import { onRequestPost as retentionRoute } from "../functions/api/owner/retention.js";

const DAY = 86400_000, NOW = Date.UTC(2026, 9, 14, 6, 0, 0), OWNER = "owner-key-for-tests-0123456789abcdef";
let raw, env;
const row = (sql, ...a) => raw.query(sql).get(...a), rows = (sql, ...a) => raw.query(sql).all(...a);
const booking = (id, status, ageDays, extra = {}) => raw.query("INSERT INTO payment(id,txn_id,amount_minor,org,payer_name,payer_email,payer_phone,status,rzp_payment_id,created_ms,paid_ms,updated_ms) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(id, "COA-" + id, 1999900, "FreshCart", "Asha", "a@example.com", "+919876543210", status, extra.rzp ?? null, NOW - ageDays * DAY, status === "paid" ? NOW - ageDays * DAY : null, NOW);
const consent = (id) => raw.query("INSERT INTO consent_record(payment_id,box,version,text_sha256,text,accepted_ms) VALUES(?,?,?,?,?,?)").run(id, "A", "v", "h", "t", NOW);
const ledger = () => JSON.stringify([rows("SELECT * FROM payment WHERE id<>'sc_old_unpaid' AND id<>'sc_old_void'"), rows("SELECT * FROM payment_attempt"), rows("SELECT * FROM payment_refund"), rows("SELECT * FROM webhook_log"), rows("SELECT * FROM consent_record WHERE payment_id NOT IN ('sc_old_unpaid','sc_old_void')")]);
beforeEach(() => {
  const d = makeD1(); raw = d.raw; env = { DB: d.db, OWNER_LEDGER_KEY: OWNER };
  booking("sc_old_unpaid", "created", 31); booking("sc_old_void", "void", 45); booking("sc_new_unpaid", "created", 5); booking("sc_old_paid", "paid", 4000, { rzp: "pay_p1" });
  booking("sc_old_failed_try", "created", 400); booking("sc_old_with_refund", "created", 400);
  for (const id of ["sc_old_unpaid", "sc_old_void", "sc_new_unpaid", "sc_old_paid", "sc_old_failed_try"]) consent(id);
  raw.query("INSERT INTO payment_attempt(rzp_payment_id,payment_id,status,updated_ms) VALUES('pay_f1','sc_old_failed_try','failed',1)").run();
  raw.query("INSERT INTO payment_attempt(rzp_payment_id,payment_id,status,updated_ms) VALUES('pay_p1','sc_old_paid','captured',1)").run();
  raw.query("INSERT INTO payment_refund(rzp_refund_id,rzp_payment_id,payment_id,amount_minor,updated_ms) VALUES('rf1','pay_x','sc_old_with_refund',1,1)").run();
  // 1st-discussion bookings (v1.4.0, RS-5): one call 400 days ago (goes), one exactly 365 days ago (kept: not older than the limit), one upcoming (kept)
  const callRow = (id, ms, name) => raw.query("INSERT INTO call_bookings(id,slot_date,slot_time,name,mobile,email,purpose,ip_hash,created_at) VALUES(?,?,?,?,?,?,?,?,?)").run(id, new Date(ms).toISOString().slice(0, 10), "11:00", name, "9876543210", name + "@example.com", "", "h", "2026-01-01T00:00:00Z");
  callRow("cb_old", NOW - 400 * DAY, "old"); callRow("cb_edge", NOW - 365 * DAY, "edge"); callRow("cb_next", NOW + 40 * DAY, "next");
  raw.query("INSERT INTO webhook_log(at_ms,signature_ok) VALUES(?,0)").run(NOW - 1000 * DAY);
  raw.query("INSERT INTO event_seen(rzp_event_id,seen_ms) VALUES('e_old',?)").run(NOW - 100 * DAY); raw.query("INSERT INTO event_seen(rzp_event_id,seen_ms) VALUES('e_new',?)").run(NOW - 1 * DAY);
  raw.query("INSERT INTO checkout_hit(who,hour,n) VALUES('all',?,1)").run(Math.floor((NOW - 3 * DAY) / 3600_000)); raw.query("INSERT INTO checkout_hit(who,hour,n) VALUES('all',?,1)").run(Math.floor(NOW / 3600_000));
});
// The route has no "now" parameter and reads the real clock, so the route test pins it to NOW; otherwise the fixed fixture ages drift past the 30-day cut-off as real time moves on.
afterEach(() => setSystemTime());
describe("retention", () => {
  test("the periods are stated in the Privacy Notice; billing records from earlier payments are an open owner item (B-31)", () => {
    expect(RETENTION).toEqual({ unpaid_booking_days: 30, seen_event_days: 90, counter_days: 2, call_booking_days: 365, signin_code_days: 30, login_log_days: 90 });
    const notice = readFileSync(new URL("../legal/privacy.frag.html", import.meta.url), "utf8");
    for (const t of ["30 days", "Kept with the booking: 365 days after the date of your discussion, then deleted"]) expect(notice).toContain(t);
    // v1.4.0 (RS-5): the 1st-discussion booking row states the same number the job uses
    expect(notice).toContain("365 days after the date of your discussion, then deleted");
    expect(notice).toMatch(/mobile number[^<]*e-mail address[^<]*project line/);
    expect(notice).not.toMatch(/forever|permanent|for ever\b|8 years|then your name, e-mail and mobile number are removed/i);
  });
  test("a dry run counts and changes nothing", async () => {
    const snap = () => JSON.stringify([rows("SELECT * FROM payment"), rows("SELECT * FROM consent_record"), rows("SELECT * FROM event_seen"), rows("SELECT * FROM checkout_hit"), rows("SELECT * FROM call_bookings")]);
    const before = snap();
    expect(await runRetention(env, { apply: false, now: NOW })).toEqual({ unpaid_bookings_deleted: 2, consent_rows_deleted: 2, seen_events_deleted: 1, counters_deleted: 1, call_bookings_deleted: 1, enquiries_deleted: 0, signin_codes_deleted: 0, login_log_deleted: 0, rate_counters_deleted: 0, tables_skipped: [] });
    expect(snap()).toBe(before);
  });
  test("applying removes only never-paid bookings with no attempt, and leaves every ledger row exactly as it was", async () => {
    const before = ledger();
    await runRetention(env, { apply: true, now: NOW });
    expect(rows("SELECT id FROM payment ORDER BY id").map((r) => r.id)).toEqual(["sc_new_unpaid", "sc_old_failed_try", "sc_old_paid", "sc_old_with_refund"]);
    expect(rows("SELECT payment_id FROM consent_record ORDER BY 1").map((r) => r.payment_id)).toEqual(["sc_new_unpaid", "sc_old_failed_try", "sc_old_paid"]);
    expect(ledger()).toBe(before);
    expect(row("SELECT payer_name, payer_email, payer_phone, org FROM payment WHERE id='sc_old_paid'")).toEqual({ payer_name: "Asha", payer_email: "a@example.com", payer_phone: "+919876543210", org: "FreshCart" });
    expect(rows("SELECT rzp_event_id FROM event_seen").map((r) => r.rzp_event_id)).toEqual(["e_new"]); expect(rows("SELECT * FROM checkout_hit").length).toBe(1);
    expect(rows("SELECT * FROM webhook_log").length).toBe(1); // the message log is a ledger record: kept
    expect((await runRetention(env, { apply: true, now: NOW })).unpaid_bookings_deleted).toBe(0);
  });
  test("v1.4.0 RS-5: a 1st-discussion booking is deleted 365 days after the call, not before; later bookings stay", async () => {
    expect(rows("SELECT id FROM call_bookings ORDER BY id").map((r) => r.id)).toEqual(["cb_edge", "cb_next", "cb_old"]);
    expect((await runRetention(env, { apply: true, now: NOW })).call_bookings_deleted).toBe(1);
    expect(rows("SELECT id FROM call_bookings ORDER BY id").map((r) => r.id)).toEqual(["cb_edge", "cb_next"]);
    expect((await runRetention(env, { apply: true, now: NOW })).call_bookings_deleted).toBe(0);
    expect((await runRetention(env, { apply: true, now: NOW + 2 * DAY })).call_bookings_deleted).toBe(1); // two days later the edge row is 367 days old
    expect(rows("SELECT id FROM call_bookings").map((r) => r.id)).toEqual(["cb_next"]);
  });
  const call = (qs, key = OWNER, e = env) => retentionRoute({ request: new Request("https://x/api/owner/retention" + qs, { method: "POST", headers: { authorization: "Bearer " + key } }), env: e });
  test("the route is owner-only, counts by default, and deletes only with apply=1 AND RETENTION_LIVE=1", async () => {
    setSystemTime(new Date(NOW));
    expect((await call("", "wrong-wrong-wrong-wrong-wrong")).status).toBe(404);
    expect(await (await call("?apply=1")).json()).toMatchObject({ ok: true, live: false, applied: false, dry_run: true });
    expect(rows("SELECT * FROM payment").length).toBe(6);
    expect(await (await call("", OWNER, { ...env, RETENTION_LIVE: "1" })).json()).toMatchObject({ applied: false });
    expect(rows("SELECT * FROM payment").length).toBe(6);
    expect(await (await call("?apply=1", OWNER, { ...env, RETENTION_LIVE: "1" })).json()).toMatchObject({ live: true, applied: true, dry_run: false });
    expect(rows("SELECT * FROM payment").length).toBe(4);
  });
  // 1.4.6 (audit P09-A1, F04): a database that lacks the payment, event, consent and counter tables must not stop the job.
  // The tables are dropped here to copy that situation. Before 1.4.6 the job stopped at the first missing table.
  test("1.4.6 F04: missing tables are skipped and named, and the 1st-discussion bookings are still deleted", async () => {
    for (const t of ["payment_attempt", "payment_refund", "payment", "consent_record", "event_seen", "checkout_hit"]) raw.exec(`DROP TABLE ${t}`);
    const dry = await runRetention(env, { apply: false, now: NOW });
    expect(dry.call_bookings_deleted).toBe(1);
    expect(dry.tables_skipped).toEqual(expect.arrayContaining(["payment", "event_seen", "checkout_hit"]));
    const res = await runRetention(env, { apply: true, now: NOW });
    expect(res.call_bookings_deleted).toBe(1);
    expect(res.unpaid_bookings_deleted).toBe(0);
    expect(res.tables_skipped.length).toBeGreaterThan(0);
    expect(rows("SELECT id FROM call_bookings ORDER BY id").map((r) => r.id)).toEqual(["cb_edge", "cb_next"]);
  });
  test("1.4.6 F04: a missing table is named in the answer, not only counted as zero", async () => {
    raw.exec("DROP TABLE event_seen");
    const res = await runRetention(env, { apply: true, now: NOW });
    expect(res.tables_skipped).toEqual(["event_seen"]);
    expect(res.call_bookings_deleted).toBe(1);
    expect(rows("SELECT id FROM payment ORDER BY id").map((r) => r.id)).toEqual(["sc_new_unpaid", "sc_old_failed_try", "sc_old_paid", "sc_old_with_refund"]); // the payment rules still run
  });
});


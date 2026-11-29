-- Free 30-minute call bookings (one-page rebuild, v1.1.0).
-- NOT applied to production by the builder. The Function also creates this table on first use (functions/_lib/schema.ts).
-- The UNIQUE key on (slot_date, slot_time) is what makes double-booking impossible: the second insert fails atomically.
-- The raw IP address is never stored; ip_hash is a salted, daily-rotating HMAC.
CREATE TABLE IF NOT EXISTS call_bookings (
  id TEXT PRIMARY KEY,
  slot_date TEXT NOT NULL,
  slot_time TEXT NOT NULL,
  name TEXT NOT NULL,
  mobile TEXT NOT NULL,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (slot_date, slot_time)
);
CREATE INDEX IF NOT EXISTS idx_call_bookings_date ON call_bookings(slot_date)

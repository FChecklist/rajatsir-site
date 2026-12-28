-- Payment for the 1st discussion (built 28 Dec 2026, switched off). NOT applied to production by the builder.
-- The Function also creates this table on first use once payment is switched on (functions/_lib/discussion-pay.ts).
CREATE TABLE IF NOT EXISTS call_payments (
  booking_id TEXT NOT NULL PRIMARY KEY,
  currency TEXT NOT NULL CHECK (currency IN ('INR','USD')),
  amount_minor INTEGER NOT NULL,
  order_id TEXT NOT NULL UNIQUE,
  key_id TEXT NOT NULL,
  payment_id TEXT,
  signature TEXT,
  reported_at TEXT,
  paid_by TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
)

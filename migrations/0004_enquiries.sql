-- Enquiries from the contact and appointment forms.
-- Retention: rows are kept 18 months after they are sent, then deleted by the owner by hand.
-- The automatic deletion job is not switched on (see the Privacy Notice, legal/privacy.frag.html).
-- The raw IP address is never stored; ip_hash is a salted, daily-rotating HMAC.
CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('contact','appointment')),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  institute TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  preferred_date TEXT NOT NULL DEFAULT '',
  preferred_slot TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT '',
  consent_at TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  email_status TEXT NOT NULL DEFAULT 'pending'
);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at);
CREATE INDEX IF NOT EXISTS idx_enquiries_email ON enquiries(email);

-- Fixed-window rate limiter counters (per ip_hash+form, and per form globally).
CREATE TABLE IF NOT EXISTS rate_hits (
  bucket TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (bucket, window_start)
);

-- Local/stub mail: used when RESEND_API_KEY is not set and MAIL_MODE=stub.
CREATE TABLE IF NOT EXISTS outbox_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  to_addr TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

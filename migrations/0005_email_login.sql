-- E-mail sign-in: one live passcode + sign-in link per e-mail address. Only HMACs are stored, never the digits.
CREATE TABLE IF NOT EXISTS email_login (
  email TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL,
  link_id TEXT NOT NULL,
  link_hash TEXT NOT NULL,
  created_ms INTEGER NOT NULL,
  expires_ms INTEGER NOT NULL,
  tries INTEGER NOT NULL DEFAULT 0,
  locked_until_ms INTEGER NOT NULL DEFAULT 0,
  used_ms INTEGER NOT NULL DEFAULT 0
);
-- Audit trail of issue / attempt / success. No digits, no tokens.
CREATE TABLE IF NOT EXISTS email_login_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at_ms INTEGER NOT NULL,
  email_hash TEXT NOT NULL,
  event TEXT NOT NULL,
  ip_hash TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_login_log_at ON email_login_log(at_ms);

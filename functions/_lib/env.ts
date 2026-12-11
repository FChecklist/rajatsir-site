export interface Env {
  DB: D1Database
  ENVIRONMENT?: string
  MAIL_MODE?: string
  /** The send switch for the 1st-discussion booking e-mails (confirmation to the booker, alert to the owner). Only the exact value "1" turns it on; unset means no booking e-mail is sent. Set by the owner, never by code. */
  BOOKING_MAIL_LIVE?: string
  RETENTION_LIVE?: string
  /** The switch for the old online payment entry (/api/checkout). Only the exact value "1" opens it. Never set in production until the owner says yes. */
  PAYMENT_LIVE?: string
  OWNER_EMAIL?: string
  /** Cloudflare Email Sending, used for the two booking e-mails only. Names only here; the values are Pages secrets the owner sets. */
  CLOUDFLARE_EMAIL_TOKEN?: string
  CLOUDFLARE_ACCOUNT_ID?: string
  MAIL_FROM?: string
  RESEND_API_KEY?: string
  TURNSTILE_SECRET?: string
  IP_SALT_SECRET?: string
  /** Signs the sign-in cookie and peppers the passcode hashes. Required: sign-in fails closed without it. */
  AUTH_SECRET?: string
}

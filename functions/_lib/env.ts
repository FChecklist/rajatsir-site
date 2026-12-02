export interface Env {
  DB: D1Database
  ENVIRONMENT?: string
  MAIL_MODE?: string
  /** The send switch for the 1st-discussion booking e-mails (confirmation to the booker, alert to the owner). Only the exact value "1" turns it on; unset means no booking e-mail is sent. Set by the owner, never by code. */
  BOOKING_MAIL_LIVE?: string
  OWNER_EMAIL?: string
  MAIL_FROM?: string
  RESEND_API_KEY?: string
  TURNSTILE_SECRET?: string
  IP_SALT_SECRET?: string
  /** Signs the sign-in cookie and peppers the passcode hashes. Required: sign-in fails closed without it. */
  AUTH_SECRET?: string
}

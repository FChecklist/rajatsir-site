export interface Env {
  DB: D1Database
  ENVIRONMENT?: string
  MAIL_MODE?: string
  OWNER_EMAIL?: string
  MAIL_FROM?: string
  RESEND_API_KEY?: string
  TURNSTILE_SECRET?: string
  IP_SALT_SECRET?: string
  /** Signs the sign-in cookie and peppers the passcode hashes. Required: sign-in fails closed without it. */
  AUTH_SECRET?: string
}

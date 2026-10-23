export interface Env {
  DB: D1Database
  ENVIRONMENT?: string
  MAIL_MODE?: string
  OWNER_EMAIL?: string
  MAIL_FROM?: string
  RESEND_API_KEY?: string
  TURNSTILE_SECRET?: string
  IP_SALT_SECRET?: string
}

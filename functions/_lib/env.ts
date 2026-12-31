export interface Env {
  DB: D1Database
  ENVIRONMENT?: string
  MAIL_MODE?: string
  /** The send switch for the 1st-discussion booking e-mails (confirmation to the booker, alert to the owner). Only the exact value "1" turns it on; unset means no booking e-mail is sent. Set by the owner, never by code. */
  BOOKING_MAIL_LIVE?: string
  RETENTION_LIVE?: string
  /** Unused since 1.4.1: no payment route is open (checkout, verify and webhook answer 410). Kept only so the type matches the old settings. */
  PAYMENT_LIVE?: string
  OWNER_EMAIL?: string
  /** Key the owner sends to the owner-only routes (/api/owner/*). Unset means those routes answer 404. */
  OWNER_LEDGER_KEY?: string
  /** Central ledger of IT Services: used only when the key is set; the address has a default in functions/api/_ledgerc.js. */
  PAY_SERVICE_KEY?: string
  PAY_SERVICE_URL?: string
  /** Owner-only Rs 1 / US$ 1 payment test (functions/console). Off unless PAYTEST_ENABLED is exactly "1". Names only; the owner sets the values. */
  PAYTEST_ENABLED?: string
  PAYTEST_OWNER_KEY?: string
  /** Switch for payment of the 1st discussion (functions/_lib/discussion-pay.ts). Set by the owner only. */
  DISCUSSION_PAY_LIVE?: string
  /** Moneypenny address and site key pair used by that payment test. */
  MNP_URL?: string
  MNP_KEY?: string
  MNP_SECRET?: string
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

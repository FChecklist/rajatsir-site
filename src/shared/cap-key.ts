/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the key used to count bookings and enquiries per e-mail address for the per-address caps (2 open bookings; 5 enquiries in 24 hours).
 * It is used for counting ONLY, never for sending mail. Gmail ignores dots and "+tag" parts, so "na.me+1@gmail.com" and "name@gmail.com" are one
 * mailbox; the same is done for googlemail.com. Other providers: only the "+tag" part is removed. Aliases on other providers that this does not
 * recognise, and catch-all domains, are NOT detected (audit P09-B7 F-B7-02).
 */
export function capKey(email: string): string {
  const e = email.trim().normalize('NFKC').toLowerCase()
  const at = e.lastIndexOf('@')
  if (at < 1) return e
  // Only a "+" after the first character is a tag; a local part that starts with "+" keeps its own key (no collapse of all such addresses).
  const raw = e.slice(0, at)
  const plus = raw.indexOf('+', 1)
  let local = plus > 0 ? raw.slice(0, plus) : raw
  let domain = e.slice(at + 1)
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    local = local.replace(/\./g, '')
    domain = 'gmail.com'
  }
  return `${local}@${domain}`
}

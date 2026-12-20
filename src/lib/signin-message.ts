/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the plain message for a sign-in that did not work. The server sends the visitor back to the page with ?signin=failed
 * (audit P09-B2 m4: before this, the failure was silent). Pure function so it can be tested.
 */

/** Returns the message to show for the page's query string, or an empty string when there is nothing to say. */
export function signInMessage(search: string): string {
  const v = new URLSearchParams(search).get('signin')
  return v === 'failed'
    ? 'That sign-in link did not work. It may have expired or been used already. Please ask for a new code or a new link below.'
    : ''
}

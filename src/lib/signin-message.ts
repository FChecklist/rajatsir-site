// Project: RAJATSIR (rajatsir-site) | Version: 1.7.7 | Change ID: CHG-RAJATSIR-20261229-REBUILD | Date: 2026-12-29
// Purpose: the message shown when a sign-in link did not work (the server sends the visitor back with ?signin=failed).
export function signInMessage(search: string): string {
  return new URLSearchParams(search).get('signin') === 'failed'
    ? 'That sign-in link did not work: it may be used, expired or replaced by a newer one. Please ask for a new code.'
    : ''
}

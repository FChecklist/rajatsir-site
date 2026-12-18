/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: loads the booking and enquiry code once, and if that download fails, shows a plain message with a
 * "Try again" button and a WhatsApp and e-mail way to reach Rajat Sir (audit P09-A1, F07). Before this, the page stayed on
 * "Loading the calendar..." with nothing else to do.
 */
import { CONTACT } from '../content/site'

/** The HTML that replaces the loading text when the code cannot be downloaded. Plain words; no jargon. */
export function islandFallbackHtml(): string {
  return (
    '<div class="banner" role="alert">' +
    '<p><b>This form could not be loaded on this connection.</b></p>' +
    '<p>Please try again. If it still does not open, write to Rajat Sir directly:</p>' +
    `<p><a href="${CONTACT.whatsappHref}">Write on WhatsApp</a> or e-mail <a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p>` +
    '<p><button type="button" class="btn btn-primary" data-retry="1">Try again</button></p>' +
    '</div>'
  )
}

/**
 * Returns a function that starts the download. It runs once; if the download fails, onFail is called.
 * The browser keeps a failed download, so "Try again" reloads the page rather than asking for the same file again.
 */
export function createIslandLoader(importChunk: () => Promise<unknown>, onFail: () => void): () => void {
  let started = false
  return () => {
    if (started) return
    started = true
    importChunk().catch(() => onFail())
  }
}

/** Replaces the loading text of every form on the page with the fallback, and makes "Try again" reload the page. */
export function showIslandFallback(islands: ArrayLike<Element>): void {
  Array.from(islands).forEach((el) => {
    if ((el as HTMLElement).dataset.hydrated) return // a form that is already live is never replaced
    el.innerHTML = islandFallbackHtml()
    el.querySelector('[data-retry]')?.addEventListener('click', () => window.location.reload())
  })
}

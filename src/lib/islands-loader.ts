// Project: RAJATSIR (rajatsir-site) | Version: 1.7.7 | Change ID: CHG-RAJATSIR-20261229-REBUILD | Date: 2026-12-29
// Purpose: fetch the booking and enquiry code once. If the download fails, say so and offer "Try again"
// instead of leaving the page on "Loading the calendar..." for ever.

export function islandFallbackHtml(): string {
  return (
    '<div class="banner" role="alert">' +
    '<p><b>This form could not be loaded on this connection.</b></p>' +
    '<p>Please try again. If it still does not open, come back later.</p>' +
    '<p><button type="button" class="btn btn-primary" data-retry="1">Try again</button></p>' +
    '</div>'
  )
}

/** Returns a function that starts the download once and calls onFail if it fails. */
export function createIslandLoader(importChunk: () => Promise<unknown>, onFail: () => void): () => void {
  let started = false
  return () => {
    if (started) return
    started = true
    importChunk().catch(onFail)
  }
}

/** Puts the message in every form's place. The browser keeps a failed download, so "Try again" reloads the page. */
export function showIslandFallback(islands: ArrayLike<Element>): void {
  Array.from(islands).forEach((el) => {
    el.innerHTML = islandFallbackHtml()
    el.querySelector('[data-retry]')?.addEventListener('click', () => window.location.reload())
  })
}

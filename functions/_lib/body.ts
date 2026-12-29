// Project: RAJATSIR (rajatsir-site) | Version: 1.7.7 | Change ID: CHG-RAJATSIR-20261229-REBUILD | Date: 2026-12-29
// Purpose: read a request body with a size cap. Reading stops once the cap is passed, so a large body is never held in memory.
// The Content-Length header is only a shortcut and may be missing; this is the real check.

/** Returns the body as text, or null when it is longer than maxBytes. */
export async function readLimited(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      return null
    }
    text += decoder.decode(value, { stream: true })
  }
}

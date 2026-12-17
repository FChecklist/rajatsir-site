// Host redirect for every request (release 1.4.5). Project 'rajat-agarwal-startup-coach'.
// Why: the one canonical address is https://startup.rajatsir.com (owner rule). Anyone who still types
// https://startupcoach.rajatsir.com lands on the canonical address with the same path and query.
// The redirect is done in code because the Cloudflare zone rule needs a token this project does not hold.
// Status: GET and HEAD get 301 (permanent, safe to cache). Any other method (POST and so on) gets 308,
// which keeps the method and body, so a form posted to the old host still arrives at the same route.
// Any request on another host is passed on unchanged with context.next().

/** The one canonical host. Everything else on the site points here. */
export const CANONICAL_HOST = 'startup.rajatsir.com'
/** The old address that must redirect to the canonical host. */
export const OLD_HOST = 'startupcoach.rajatsir.com'

/** Minimal shape of the Pages middleware context (only the parts used here). */
type MiddlewareCtx = { request: Request; next: () => Promise<Response> }

/** Builds the redirect answer for the old host, or returns null when the request is not for the old host. */
export function hostRedirect(request: Request): Response | null {
  const url = new URL(request.url)
  // Host names are not case-sensitive, and a trailing dot on the name is the same host.
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (host !== OLD_HOST) return null
  const target = `https://${CANONICAL_HOST}${url.pathname}${url.search}`
  const method = request.method.toUpperCase()
  const status = method === 'GET' || method === 'HEAD' ? 301 : 308
  return new Response(null, { status, headers: { Location: target, 'Cache-Control': status === 301 ? 'public, max-age=3600' : 'no-store' } })
}

export const onRequest = async (ctx: MiddlewareCtx): Promise<Response> => {
  const redirected = hostRedirect(ctx.request)
  if (redirected) return redirected
  return ctx.next()
}

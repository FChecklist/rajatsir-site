// RAJATSIR | 2027-01-02 | Owner: the site is a marketing page with no login for anyone. Enquiries needed a sign-in, so POST is closed.
// Nothing is read, written or sent. The old handler code stays in functions/_lib, unrouted.
export const onRequestPost: PagesFunction = () =>
  new Response(JSON.stringify({ ok: false, error: 'closed' }), { status: 410, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

// Every other method on this path is refused.
export const onRequest: PagesFunction = () =>
  new Response(JSON.stringify({ ok: false, error: 'method_not_allowed' }), {
    status: 405,
    headers: { Allow: 'POST', 'Content-Type': 'application/json' },
  })

// RAJATSIR | 2027-01-02 | Owner: the site is a marketing page with no login for anyone. This address is closed.
// Every method gets 410. Nothing is read, written or sent. The old handler code stays in functions/_lib, unrouted.
export const onRequest: PagesFunction = () =>
  new Response(JSON.stringify({ ok: false, error: 'closed' }), { status: 410, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

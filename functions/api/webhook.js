// Closed for release 1 (patch 1.4.1, 12 Dec 2026). Payments are off on this site: the legacy payment webhook route answers 410 for every POST, so no payment message is read or recorded.
// It checks nothing, opens no order, writes no row and calls no payment service. Payments go only through IT Services by Rajat Agarwal.
// The earlier code (verification with the payment provider's signature, ledger writes, confirmation e-mails) is kept in git history at e9a0fa1.
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
export const onRequestPost = (_context) =>
  json({ error: "Payment on this page is not open. Rajat Sir's office confirms your booking by e-mail.", off: true }, 410);
export const onRequest = () => json({ error: "Not found." }, 404);

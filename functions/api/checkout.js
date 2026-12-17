// Legacy checkout: CLOSED for good (owner decision, 10 Dec 2026). Every POST is refused with 410 and nothing else happens:
// no check, no order, no database write, no call to Razorpay. Payments go only through IT Services by Rajat Agarwal.
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
export const onRequestPost = (_context) =>
  json({ error: "This address is closed. To book, use the booking form on the home page.", off: true }, 410);
export const onRequest = () => json({ error: "Not found." }, 404);

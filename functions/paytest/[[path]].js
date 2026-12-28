// Project RAJATSIR, CHG-RAJATSIR-20261228-CONSOLE, 28 Dec 2026. The payment test moved to the owner-only page /console/; this earlier address sends there.
// While the test is off, nothing is here (as before).
export const onRequest = ({ env }) => env.PAYTEST_ENABLED === "1"
  ? new Response(null, { status: 302, headers: { location: "/console/", "cache-control": "no-store" } })
  : new Response("Not found", { status: 404 });

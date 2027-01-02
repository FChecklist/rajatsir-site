// Project: RAJATSIR (rajatsir-site) | Version: 1.7.13 | Change ID: CHG-RAJATSIR-20270102-001 | Date: 2027-01-02
// Purpose (RS-17): GET /api/owner/screen is a simple screen for the owner to read the coming bookings.
// The page holds no data and needs no secret to open. The list comes from /api/owner/bookings, which answers only
// when the owner key typed on this page is right. It is served by code so it carries its own safety headers and mark.

const HTML = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Coming bookings | Rajat Sir</title></head><body style="font-family:sans-serif;margin:0;padding:0 16px"><div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true" style="font-size:6px;font-weight:700;line-height:1;text-align:center">\u0967\u0969\u096f</div><main><h1>Coming bookings</h1><form id="f" method="post" autocomplete="off"><p><label for="k">Owner key</label><br><input id="k" type="password" required autocomplete="off"></p><p><button type="submit" style="font:inherit;padding:10px 16px">Show bookings</button></p></form><p id="msg" role="status"></p><ul id="list"></ul></main><script src="/owner-list.js"></script></body></html>`

export const onRequestGet = (): Response =>
  new Response(HTML, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      // Only this site's own script may run and it may only call this site.
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex',
    },
  })

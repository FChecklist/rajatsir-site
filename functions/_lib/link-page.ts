// Project: RAJATSIR (rajatsir-site) | Version: 1.7.7 | Change ID: CHG-RAJATSIR-20261229-REBUILD | Date: 2026-12-29
// Purpose: the small page behind the e-mail sign-in link. It has one button; the form posts back to the same address.
// It is a complete page of its own (no script, no outside file), so it carries its own safety headers and the owner's small mark.

const TEXT = {
  confirm: ['Confirm sign-in', 'Press the button to sign in on this device.'],
  refused: ['Sign-in not completed', 'Please open the link from your e-mail again and press the button, or ask for a new code on the website.'],
  limited: ['Too many tries', 'Please try again later, or type the 6-digit code on the website.'],
} as const

export function linkPage(kind: keyof typeof TEXT, status: number): Response {
  const [title, line] = TEXT[kind]
  const button = kind === 'confirm' ? '<form method="post"><button type="submit" style="font:inherit;font-weight:700;padding:12px 20px">Confirm sign-in</button></form>' : ''
  const html = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Rajat Sir</title></head><body style="font-family:sans-serif;margin:0;padding:0 16px;text-align:center"><div class="mark139 notranslate" lang="hi" translate="no" aria-hidden="true" style="font-size:6px;font-weight:700;line-height:1">\u0967\u0969\u096f</div><main><h1>${title}</h1><p>${line}</p>${button}<p><a href="/#book">Back to the website</a></p></main></body></html>`
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      // The address holds the sign-in token: never pass it to another site. ("no-referrer" would also hide the origin of the button press.)
      'Referrer-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex',
    },
  })
}

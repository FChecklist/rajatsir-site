// Project: RAJATSIR (rajatsir-site) | Date: 2027-01-02
// Purpose: owner order: a marketing page with no login for anyone. Run `bun run build` first.
import { describe, expect, test } from 'bun:test'
import { readFileSync, readdirSync } from 'node:fs'
import { onRequest as authLink } from '../functions/api/auth/link'
import { onRequest as authLogout } from '../functions/api/auth/logout'
import { onRequest as authMe } from '../functions/api/auth/me'
import { onRequest as authStart } from '../functions/api/auth/start'
import { onRequest as authVerify } from '../functions/api/auth/verify'
import { onRequest as booking } from '../functions/api/booking'
import { onRequestPost as enquiry } from '../functions/api/enquiry'

describe('no visitor sign-in', () => {
  test('the sign-in, booking and enquiry addresses answer 410 and set no cookie', async () => {
    for (const route of [authLink, authLogout, authMe, authStart, authVerify, booking, enquiry]) {
      const r = await (route as unknown as () => Response)()
      expect(r.status).toBe(410)
      expect(r.headers.get('set-cookie')).toBeNull()
    }
  })
  test('the built site has no form, no form code and no sign-in call', () => {
    const html = readFileSync('dist/index.html', 'utf8')
    expect(html).not.toMatch(/<form|<input|data-island/)
    expect(html).toContain('href="mailto:with@rajatsir.com?subject=Booking"')
    for (const f of readdirSync('dist/assets').filter((n) => n.endsWith('.js'))) {
      expect([f, readFileSync('dist/assets/' + f, 'utf8').match(/api\/auth|api\/booking|turnstile/)?.[0] ?? null]).toEqual([f, null])
    }
  })
})

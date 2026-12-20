/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the enquiry route. 1.4.6: the wrong-method answer carries the release number (audit P09-B5 m-6).
 */
import type { Env } from '../_lib/env'
import { handleEnquiry } from '../_lib/enquiry'
import { APP_VERSION } from '../../src/shared/enquiry'

export const onRequestPost: PagesFunction<Env> = (ctx) => handleEnquiry(ctx.request, ctx.env)

// Every other method on this path is refused.
export const onRequest: PagesFunction<Env> = () =>
  new Response(JSON.stringify({ ok: false, error: 'method_not_allowed', version: APP_VERSION }), {
    status: 405,
    headers: { Allow: 'POST', 'Content-Type': 'application/json' },
  })

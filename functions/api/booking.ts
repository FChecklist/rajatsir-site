/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the booking route. 1.4.6: the wrong-method answer carries the release number (audit P09-B5 m-6).
 */
import type { Env } from '../_lib/env'
import { handleAvailability, handleBooking } from '../_lib/booking'
import { APP_VERSION } from '../../src/shared/booking'

export const onRequestGet: PagesFunction<Env> = (ctx) => handleAvailability(ctx.env)
export const onRequestPost: PagesFunction<Env> = (ctx) => handleBooking(ctx.request, ctx.env)

export const onRequest: PagesFunction<Env> = () =>
  new Response(JSON.stringify({ ok: false, error: 'method_not_allowed', version: APP_VERSION }), {
    status: 405,
    headers: { Allow: 'GET, POST', 'Content-Type': 'application/json' },
  })

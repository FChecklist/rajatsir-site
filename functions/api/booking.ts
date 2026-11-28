import type { Env } from '../_lib/env'
import { handleAvailability, handleBooking } from '../_lib/booking'

export const onRequestGet: PagesFunction<Env> = (ctx) => handleAvailability(ctx.env)
export const onRequestPost: PagesFunction<Env> = (ctx) => handleBooking(ctx.request, ctx.env)

export const onRequest: PagesFunction<Env> = () =>
  new Response(JSON.stringify({ ok: false, error: 'method_not_allowed' }), {
    status: 405,
    headers: { Allow: 'GET, POST', 'Content-Type': 'application/json' },
  })

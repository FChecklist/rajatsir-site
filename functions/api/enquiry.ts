import type { Env } from '../_lib/env'
import { handleEnquiry } from '../_lib/enquiry'

export const onRequestPost: PagesFunction<Env> = (ctx) => handleEnquiry(ctx.request, ctx.env)

// Every other method on this path is refused.
export const onRequest: PagesFunction<Env> = () =>
  new Response(JSON.stringify({ ok: false, error: 'method_not_allowed' }), {
    status: 405,
    headers: { Allow: 'POST', 'Content-Type': 'application/json' },
  })

import type { Env } from '../../_lib/env'
import { handleVerify } from '../../_lib/auth'

export const onRequestPost: PagesFunction<Env> = (ctx) => handleVerify(ctx.request, ctx.env)

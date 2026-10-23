import type { Env } from '../../_lib/env'
import { handleMe } from '../../_lib/auth'

export const onRequestGet: PagesFunction<Env> = (ctx) => handleMe(ctx.request, ctx.env)

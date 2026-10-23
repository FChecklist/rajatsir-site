import type { Env } from '../../_lib/env'
import { handleLink } from '../../_lib/auth'

export const onRequestGet: PagesFunction<Env> = (ctx) => handleLink(ctx.request, ctx.env)

import type { Env } from '../../_lib/env'
import { handleStart } from '../../_lib/auth'

export const onRequestPost: PagesFunction<Env> = (ctx) => handleStart(ctx.request, ctx.env)

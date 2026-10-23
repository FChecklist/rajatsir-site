import type { Env } from '../../_lib/env'
import { handleLogout } from '../../_lib/auth'

export const onRequestPost: PagesFunction<Env> = (ctx) => handleLogout(ctx.request)

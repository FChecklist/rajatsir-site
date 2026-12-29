// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
import type { Env } from '../../_lib/env'
import { handleLink } from '../../_lib/auth'

// GET shows the one-button page; POST (the button) signs in.
export const onRequestGet: PagesFunction<Env> = (ctx) => handleLink(ctx.request, ctx.env)
export const onRequestPost: PagesFunction<Env> = (ctx) => handleLink(ctx.request, ctx.env)

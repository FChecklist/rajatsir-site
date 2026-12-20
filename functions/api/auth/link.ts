/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the sign-in link route. GET shows the one-button page; POST (the button) signs in once. 1.4.6 (audit P09-A1, F05).
 */
import type { Env } from '../../_lib/env'
import { handleLink } from '../../_lib/auth'

// Opening the link from the e-mail only shows a page (see handleLink in auth.ts). It does not sign in.
export const onRequestGet: PagesFunction<Env> = (ctx) => handleLink(ctx.request, ctx.env)

// The button on that page sends the sign-in here. Only this step uses up the link.
export const onRequestPost: PagesFunction<Env> = (ctx) => handleLink(ctx.request, ctx.env)

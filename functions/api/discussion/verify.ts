// Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
// Purpose: POST /api/discussion/verify - confirms a payment through IT Services before the booking is marked paid.
import { handleVerify, type PayEnv } from '../../_lib/discussion-pay'

export const onRequestPost: PagesFunction<PayEnv> = (ctx) => handleVerify(ctx.request as unknown as Request, ctx.env)

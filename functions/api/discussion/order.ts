// Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
// Purpose: POST /api/discussion/order - opens the order through IT Services. Answers 503 while switched off.
import { handleOrder, type PayEnv } from '../../_lib/discussion-pay'

export const onRequestPost: PagesFunction<PayEnv> = (ctx) => handleOrder(ctx.request as unknown as Request, ctx.env)

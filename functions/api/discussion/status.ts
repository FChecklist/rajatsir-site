// Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
// Purpose: GET /api/discussion/status - is online payment for the 1st discussion on? (off today)
import { handleStatus, type PayEnv } from '../../_lib/discussion-pay'

export const onRequestGet: PagesFunction<PayEnv> = (ctx) => handleStatus(ctx.request as unknown as Request, ctx.env)

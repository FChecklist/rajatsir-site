/**
 * Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
 * Purpose: opens the IT Services payment frame over the page, hands it the order and returns what happened.
 * Messages are accepted only from that frame and that address. Nothing returned here is proof of payment: the server checks it.
 */
import { PAY_FRAME_URL } from '../shared/discussion-price'

export type FrameResult =
  | { t: 'paid'; resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string } }
  | { t: 'dismissed' }
  | { t: 'failed'; message?: string }

export function openPayFrame(opts: Record<string, unknown>): Promise<FrameResult> {
  const origin = new URL(PAY_FRAME_URL).origin
  return new Promise((resolve) => {
    const frame = document.createElement('iframe')
    frame.className = 'payframe'
    frame.title = 'Payment'
    frame.allow = 'payment *'
    let ready = false
    const finish = (r: FrameResult) => {
      window.removeEventListener('message', onMessage)
      window.clearTimeout(timer)
      frame.remove()
      resolve(r)
    }
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== frame.contentWindow || !e.data) return
      if (e.data.t === 'ready' && !ready) {
        ready = true
        window.clearTimeout(timer)
        frame.contentWindow?.postMessage({ t: 'open', opts }, origin)
      } else if (e.data.t === 'paid' || e.data.t === 'dismissed' || e.data.t === 'failed') finish(e.data as FrameResult)
    }
    // If the frame never says it is ready, give up instead of leaving a blank cover over the page.
    const timer = window.setTimeout(() => finish({ t: 'failed' }), 20_000)
    window.addEventListener('message', onMessage)
    frame.src = PAY_FRAME_URL
    document.body.appendChild(frame)
  })
}

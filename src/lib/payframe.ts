// Razorpay's window runs inside the pay frame of the website registered with Razorpay (IT Services by Rajat Agarwal).
// Only the signed result comes back to this page. Ported unchanged in behaviour from the Startup Coach site.
export interface RazorpayOrder {
  keyId: string
  orderId: string
  amount: number
  currency: string
  name: string
  description: string
  prefill: unknown
  notes: unknown
  theme: unknown
  config: unknown
}
export interface PaidResponse {
  razorpay_payment_id: string
  razorpay_order_id: string
  razorpay_signature: string
}

export function payViaFrame(rz: RazorpayOrder, hop: string): Promise<PaidResponse> {
  return new Promise((resolve, reject) => {
    const origin = new URL(hop).origin
    const wrap = document.createElement('div')
    const fr = document.createElement('iframe')
    let timer: ReturnType<typeof setTimeout>
    const done = <T,>(fn: (v: T) => void, v: T) => {
      window.removeEventListener('message', onMsg)
      clearTimeout(timer)
      wrap.remove()
      fn(v)
    }
    wrap.className = 'payover'
    wrap.setAttribute('role', 'dialog')
    wrap.setAttribute('aria-label', 'Secure payment')
    fr.src = hop
    fr.title = 'Secure payment'
    fr.setAttribute('allow', 'payment')
    fr.className = 'payframe'
    wrap.appendChild(fr)
    const opts = { key: rz.keyId, order_id: rz.orderId, amount: rz.amount, currency: rz.currency, name: rz.name, description: rz.description, prefill: rz.prefill, notes: rz.notes, theme: rz.theme, config: rz.config }
    timer = setTimeout(() => done(reject, new Error('Could not reach the payment service. Check your internet and try again.')), 30000)
    function onMsg(ev: MessageEvent) {
      if (ev.origin !== origin || ev.source !== fr.contentWindow || !ev.data) return
      const d = ev.data as { t?: string; message?: string; resp?: PaidResponse }
      if (d.t === 'ready') {
        clearTimeout(timer)
        fr.contentWindow!.postMessage({ t: 'open', opts }, origin)
      } else if (d.t === 'dismissed') done(reject, Object.assign(new Error('Payment was cancelled. Nothing was charged.'), { cancelled: true }))
      else if (d.t === 'failed') done(reject, new Error(String(d.message || 'The payment failed. Nothing was charged.').slice(0, 300)))
      else if (d.t === 'paid' && d.resp) done(resolve, d.resp)
    }
    window.addEventListener('message', onMsg)
    document.body.appendChild(wrap)
  })
}

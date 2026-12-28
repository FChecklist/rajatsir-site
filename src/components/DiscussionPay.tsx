/**
 * Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
 * Purpose: the offer to pay for the 1st discussion, shown after a booking. It shows NOTHING while the server says payment is off.
 */
import { useEffect, useState } from 'react'
import { DISCUSSION_PRICE, currencyForCountry } from '../shared/discussion-price'
import { openPayFrame } from '../lib/payframe'

export function DiscussionPay({ bookingRef, email }: { bookingRef: string; email: string }) {
  const [on, setOn] = useState(false)
  const [country, setCountry] = useState('') // '' until known or chosen; 'ZZ' means "outside India"
  const [state, setState] = useState<'idle' | 'busy' | 'paid' | 'unconfirmed'>('idle')
  const [message, setMessage] = useState('')
  const [locked, setLocked] = useState(false) // true once an order exists: its money cannot be changed
  const [proof, setProof] = useState<unknown>(null) // what the payment window reported, kept for "Check again"

  useEffect(() => {
    fetch('/api/discussion/status', { headers: { Accept: 'application/json' } })
      .then((r) => r.json() as Promise<{ on?: boolean; country?: string | null }>)
      .then((j) => {
        setOn(j.on === true)
        if (j.country) setCountry(j.country === 'IN' ? 'IN' : 'ZZ')
      })
      .catch(() => setOn(false))
  }, [])

  if (!on) return null
  if (state === 'paid') return <p role="status">Your payment is received. Thank you.</p>

  const post = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const price = country ? DISCUSSION_PRICE[currencyForCountry(country)].label : ''
  const unconfirmed = `Your payment could not be confirmed yet. Please do not pay again; write to Rajat Sir with booking number ${bookingRef}.`

  // Asks the server to check a reported payment. Until it says paid, or that the payment failed, no Pay button is shown.
  async function check(resp: unknown) {
    setState('busy')
    try {
      const v = await post('/api/discussion/verify', resp)
      if (v.ok) return setState('paid')
      const j = (await v.json().catch(() => ({}))) as { error?: string }
      if (j.error === 'payment_failed') {
        setProof(null)
        setMessage('The payment failed. Your booking is kept.')
        return setState('idle')
      }
    } catch {
      // fall through: not confirmed
    }
    setMessage(unconfirmed)
    setState('unconfirmed')
  }

  async function pay() {
    setState('busy')
    setMessage('')
    try {
      const r = await post('/api/discussion/order', { ref: bookingRef, email, country })
      const o = (await r.json()) as { ok?: boolean; keyId?: string; orderId?: string; amount?: number; currency?: string; prefill?: unknown; error?: string }
      if (!r.ok || !o.ok) {
        if (o.error === 'payment_pending') {
          setMessage(unconfirmed)
          return setState('unconfirmed')
        }
        if (o.error === 'currency_locked') {
          setCountry(o.currency === 'INR' ? 'IN' : 'ZZ')
          setLocked(true)
          setMessage(`A payment for this booking was already started at the other price. To change it, write to Rajat Sir with booking number ${bookingRef}.`)
        } else setMessage(o.error === 'already_paid' ? 'This booking is already paid.' : 'Payment could not be started. Your booking is kept.')
        return setState('idle')
      }
      setLocked(true)
      const res = await openPayFrame({ key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, prefill: o.prefill, name: 'IT Services by Rajat Agarwal', description: '1st discussion (30 minutes)' })
      if (res.t !== 'paid') {
        setMessage(res.t === 'failed' && res.message ? res.message : 'The payment was not completed. Your booking is kept.')
        return setState('idle')
      }
      setProof(res.resp)
      await check(res.resp)
    } catch {
      setMessage('The server could not be reached. Your booking is kept.')
      setState('idle')
    }
  }

  if (state === 'unconfirmed') {
    return (
      <div className="pay">
        <p role="status">{message}</p>
        {proof ? (
          <button className="btn btn-primary" type="button" onClick={() => void check(proof)}>
            Check again
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="pay">
      <fieldset disabled={locked || state === 'busy'}>
        <legend>Pay for the 1st discussion (30 minutes)</legend>
        <label>
          <input type="radio" name="pay-country" checked={country === 'IN'} onChange={() => setCountry('IN')} /> I am in India ({DISCUSSION_PRICE.INR.label})
        </label>
        <label>
          <input type="radio" name="pay-country" checked={country !== '' && country !== 'IN'} onChange={() => setCountry('ZZ')} /> I am outside India ({DISCUSSION_PRICE.USD.label})
        </label>
      </fieldset>
      <button className="btn btn-primary" type="button" disabled={!country || state === 'busy'} onClick={() => void pay()}>
        {state === 'busy' ? 'Please wait…' : price ? `Pay ${price}` : 'Choose where you are'}
      </button>
      <p className="small">The payment is taken by IT Services by Rajat Agarwal through Razorpay.</p>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </div>
  )
}

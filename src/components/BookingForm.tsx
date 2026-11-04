import { useEffect, useRef, useState } from 'react'
import { CONSENT_TEXTS, CONSENT_VERSION } from '../../functions/api/_consent.js'
import { CONTACT, ITS, MAX_STARTUPS, PRICE_INR, money } from '../content/site'
import { payViaFrame, type PaidResponse, type RazorpayOrder } from '../lib/payframe'
import { useVerifiedEmail } from '../lib/session'
import { VerifyEmail } from './VerifyEmail'

// A message is never left bare: a polite title, what happened, exact steps, and the box to fix.
const CALL = `call ${CONTACT.phoneDisplay}`
const GUIDE: [RegExp, string, string, string[], string][] = [
  [/verify your e-mail/i, 'Please verify your e-mail first', 'We send your receipt and your private access link to this address, so we check it first.', ['Verify your e-mail in the box above.', 'Press the pay button again.'], ''],
  [/tick all three boxes/i, 'Please tick the three boxes', 'We need your agreement to the three points before we take a payment.', ['Read the three points above the pay button.', 'Tick each box.', 'Press the pay button again.'], 'consent_a'],
  [/enter your name/i, 'Please type your name', 'We need your name for the booking and the receipt.', ['Type your name in the Name box.', 'Press the pay button again.'], 'f-name'],
  [/startup's name/i, "Please type your startup's name", 'We need it to put on your booking.', ["Type your startup's name in its box.", 'Press the pay button again.'], 'f-startup'],
  [/10-digit Indian mobile/i, 'Please check your mobile number', 'We need a 10-digit mobile number that starts with 6, 7, 8 or 9.', ['Type just the 10 digits, with no spaces.', 'Press the pay button again.'], 'f-phone'],
  [/fill in the form|too-fast/i, 'Please take a moment and try again', 'The form was sent a little too fast. Nothing is lost.', ['Check your details once more.', 'Press the pay button again.'], ''],
  [/too many booking attempts/i, 'Please give it a little time', 'There were many attempts just now. Nothing is lost.', ['Wait a few minutes and press the pay button again.', `Or ${CALL} and we will book your seat.`], ''],
  [/being switched on|not switched on/i, 'Online payment is not open just yet', 'You can still book your seat with us directly.', [`Please ${CALL}.`, 'We will book your seat and send the receipt.'], ''],
  [/still waiting for Razorpay|could not be verified|could not match this payment|did not match the order/i, 'We are still confirming your payment', 'If money was taken, your seat is safe. This is not your doing.', ['Do not pay again.', `Write to ${CONTACT.email} with your payment ID, or ${CALL}.`, 'We will confirm your seat.'], ''],
  [/could not reach|not reachable|internet/i, 'We could not reach the service', 'Your internet may have dropped, or the service is busy for a moment. Nothing is lost and nothing was charged by this attempt.', ['Check your internet.', 'Wait a minute and press the pay button again.'], ''],
  [/could not start your payment/i, 'The payment could not start', 'This is not your doing. Nothing was charged.', ['Press the pay button again in a minute.', `If it keeps happening, ${CALL}.`], ''],
]

interface Guide { title: string; text: string; steps: string[]; field: string }
function guideFor(t: string): Guide {
  for (const [re, title, text, steps, field] of GUIDE) if (re.test(t)) return { title, text, steps, field }
  return { title: 'That did not go through', text: t.length < 160 ? t : 'Something went wrong. Nothing is lost.', steps: ['Press the pay button again.', `If it keeps happening, ${CALL}.`], field: '' }
}

interface Done { name: string; startups: number; startup: string; total: number; paymentId: string; accessLink?: string }

async function api<T>(path: string, body: unknown): Promise<T & { _status: number }> {
  let r: Response
  try {
    r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw new Error('We could not reach the service. Please check your internet and try again.')
  }
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>
  if (!r.ok && r.status !== 202) throw new Error(String(j.error || 'Something went wrong. Please try again.'))
  return { ...(j as T), _status: r.status }
}
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

async function confirmPayment(resp: PaidResponse) {
  for (let i = 0; i < 60; i++) {
    // Razorpay may need a moment: ask every 4 seconds, for up to 4 minutes
    const r = await api<{ ok?: boolean; name: string; startups: number; startup: string; total: number; paymentId: string; accessLink?: string }>('/api/verify', resp)
    if (r.ok) return r
    await sleep(4000)
  }
  throw new Error(`We are still waiting for Razorpay to confirm your payment. If money was taken, your seat is safe: write to ${CONTACT.email} with your payment ID ${resp.razorpay_payment_id}.`)
}

export function BookingForm() {
  const { email, setEmail } = useVerifiedEmail()
  const [qty, setQty] = useState(1)
  const [guide, setGuide] = useState<Guide | null>(null)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const opened = useRef(0)
  const msgRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    opened.current = Date.now() // the server checks that the form was open for a believable time (bot check)
  }, [])

  const show = (t: string) => {
    const g = guideFor(t)
    setGuide(g)
    setTimeout(() => {
      const el = g.field ? (document.getElementById(g.field) ?? document.querySelector<HTMLElement>(`[name="${g.field}"]`)) : null
      if (el) {
        el.setAttribute('aria-invalid', 'true')
        const clear = () => { el.removeAttribute('aria-invalid'); el.removeEventListener('input', clear); el.removeEventListener('change', clear) }
        el.addEventListener('input', clear)
        el.addEventListener('change', clear)
        el.scrollIntoView({ block: 'center' })
        el.focus({ preventScroll: true })
      } else {
        msgRef.current?.scrollIntoView({ block: 'center' })
        msgRef.current?.focus({ preventScroll: true })
      }
    }, 0)
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setGuide(null)
    const f = new FormData(e.currentTarget)
    const body = {
      name: f.get('name'),
      startup: f.get('startup'),
      email,
      phone: f.get('phone'),
      qty: Number(f.get('qty')),
      website: f.get('website'),
      t: Date.now() - opened.current,
      consent: f.get('consent_a') && f.get('consent_b') && f.get('consent_c') ? { v: CONSENT_VERSION, boxes: ['A', 'B', 'C'] } : null,
    }
    if (!email) return show('Please verify your e-mail first.')
    if (!body.consent) return show('Please tick all three boxes to continue.')
    if (String(body.name).trim().length < 2) return show('Please enter your name.')
    if (String(body.startup).trim().length < 2) return show("Please enter your startup's name.")
    if (!/^[6-9]\d{9}$/.test(String(body.phone).replace(/\D/g, '').replace(/^(91|0)+(?=\d{10}$)/, ''))) return show('Please enter a valid 10-digit Indian mobile number.')
    setBusy(true)
    setLabel('Starting your payment…')
    try {
      const order = await api<{ razorpay: RazorpayOrder; hop: string }>('/api/checkout', body)
      setLabel('Complete the payment in the Razorpay window')
      const resp = await payViaFrame(order.razorpay, order.hop)
      setLabel('Confirming your payment…')
      const res = await confirmPayment(resp)
      setDone({ name: res.name, startups: res.startups, startup: res.startup, total: res.total, paymentId: res.paymentId, accessLink: res.accessLink })
    } catch (err) {
      const m = (err as Error).message || 'Something went wrong. Please try again.'
      if (/verify your e-mail/i.test(m)) setEmail(null)
      show(m)
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="done" role="status" tabIndex={-1} ref={(el) => el?.focus()}>
        <h3>Payment received. Your seat is booked.</h3>
        <p>
          Thank you, {done.name}. {done.startups} {done.startups > 1 ? 'seats' : 'seat'} for {done.startup}, {money(done.total)}. Razorpay payment ID: {done.paymentId}.
        </p>
        <div className="small">
          <b>What you accepted (version {CONSENT_VERSION}):</b>
          <ol>
            <li>{CONSENT_TEXTS.A}</li>
            <li>{CONSENT_TEXTS.B}</li>
            <li>{CONSENT_TEXTS.C}</li>
          </ol>
        </div>
        <p className="small">We have e-mailed your confirmation and your private access link. Open Proof Forge from that e-mail, or use the button below.</p>
        {done.accessLink && (
          <p>
            <a className="btn btn-primary" href={done.accessLink}>
              Open Proof Forge
            </a>
          </p>
        )}
      </div>
    )
  }

  return (
    <div>
      <VerifyEmail email={email} onVerified={setEmail} idp="book-v" next="book" />
      <form id="pay" className="form" onSubmit={onSubmit} noValidate hidden={!email}>
        <h3>Your details</h3>
        <div className="field">
          <label htmlFor="f-name">Your name</label>
          <input id="f-name" name="name" autoComplete="name" required maxLength={80} />
        </div>
        <div className="field">
          <label htmlFor="f-startup">Startup name</label>
          <input id="f-startup" name="startup" autoComplete="organization" required maxLength={100} />
        </div>
        <div className="field">
          <label htmlFor="f-phone">Mobile number</label>
          <div className="ph">
            <span aria-hidden="true">+91</span>
            <input id="f-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" required maxLength={14} aria-label="Mobile number, 10 digits" />
          </div>
        </div>
        <div className="field">
          <label htmlFor="f-qty">Number of startups</label>
          <select id="f-qty" name="qty" value={qty} onChange={(e) => setQty(Number(e.target.value))}>
            {Array.from({ length: MAX_STARTUPS }, (_, i) => i + 1).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="hp" aria-hidden="true">
          <label htmlFor="f-web">Website</label>
          <input id="f-web" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <p className="small">
          We use your name, e-mail and mobile number to confirm your payment, send your private access link and e-mail you about your progress. The programme tool locks what you enter on your own device. You can withdraw your consent at any time by e-mail. See the{' '}
          <a href="/privacy" target="_blank" rel="noopener">Privacy Notice</a>.
        </p>
        <fieldset className="consent">
          <legend>Please tick each box</legend>
          <label className="chk">
            <input type="checkbox" id="consent_a" name="consent_a" required />
            <span>
              I agree to the <a href="/terms" target="_blank" rel="noopener">Terms and Conditions</a> and the <a href={`${ITS}/policies/startup-coach/`} target="_blank" rel="noopener">Refund Policy</a>.
            </span>
          </label>
          <label className="chk">
            <input type="checkbox" id="consent_b" name="consent_b" required />
            <span>
              I agree that my name, e-mail address and mobile number are used to confirm my payment, send my private access link and e-mail me about my progress, as set out in the{' '}
              <a href="/privacy" target="_blank" rel="noopener">Privacy Notice</a>.
            </span>
          </label>
          <label className="chk">
            <input type="checkbox" id="consent_c" name="consent_c" required />
            <span>I understand that no funding or other result is promised.</span>
          </label>
        </fieldset>
        <p className="total" aria-live="polite">
          Total <b>{money(PRICE_INR * qty)}</b>
        </p>
        <div ref={msgRef} className={guide ? 'msg' : 'msg empty'} role="alert" tabIndex={-1}>
          {guide && (
            <>
              <div className="msg-title">{guide.title}</div>
              <div>{guide.text}</div>
              <ol>
                {guide.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </>
          )}
        </div>
        <button className="btn btn-primary pay" id="go" type="submit" disabled={busy}>
          {busy ? label : `Pay ${money(PRICE_INR * qty)} securely`}
        </button>
        <p className="small">
          Seller: IT Services by Rajat Agarwal. <a href="/terms" target="_blank" rel="noopener">Terms and Conditions</a> · <a href="/legal-position" target="_blank" rel="noopener">Legal position</a> · <a href={`${ITS}/privacy/`} target="_blank" rel="noopener">Privacy Policy</a> · <a href={`${ITS}/policies/startup-coach/`} target="_blank" rel="noopener">Refund Policy</a>
        </p>
        <p className="small">
          Prefer to talk first? Message us on WhatsApp: <a href={CONTACT.whatsappHref} target="_blank" rel="noopener">{CONTACT.phoneDisplay}</a>.
        </p>
      </form>
    </div>
  )
}

import { useEffect, useId, useRef, useState } from 'react'
import { MODES, ROLES, SLOTS, normalise, validateEnquiry, type EnquiryKind, type FieldErrors } from '../shared/enquiry'

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, o: Record<string, unknown>) => string
      reset: (id?: string) => void
    }
  }
}

const SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY ?? '1x00000000000000000000AA' // Cloudflare's public always-pass test key

let scriptPromise: Promise<void> | undefined
function loadTurnstile(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('turnstile'))
    document.head.appendChild(s)
  })
  return scriptPromise
}

export function EnquiryForm({ kind, id }: { kind: EnquiryKind; id: string }) {
  const uid = useId()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')
  const [banner, setBanner] = useState('')
  const tokenRef = useRef('')
  const boxRef = useRef<HTMLDivElement>(null)
  const widgetRef = useRef<string | undefined>(undefined)
  const started = useRef(false)
  const [today, setToday] = useState('') // set after mount so server and browser markup match
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), [])

  // Load the bot check only when the visitor starts using the form (keeps first load light).
  const start = () => {
    if (started.current) return
    started.current = true
    loadTurnstile()
      .then(() => {
        if (!boxRef.current || !window.turnstile) return
        widgetRef.current = window.turnstile.render(boxRef.current, {
          sitekey: SITEKEY,
          appearance: 'interaction-only',
          callback: (t: string) => (tokenRef.current = t),
          'expired-callback': () => (tokenRef.current = ''),
        })
      })
      .catch(() => setBanner('The security check could not load. Please check your connection and try again.'))
  }
  useEffect(() => {
    const el = document.getElementById(id)
    if (el && window.location.hash === `#${id}`) el.scrollIntoView()
  }, [id])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const raw = Object.fromEntries(fd.entries()) as Record<string, unknown>
    raw.kind = kind
    raw.consent = fd.get('consent') === 'on'
    const v = normalise(raw)
    const errs = validateEnquiry(v)
    setErrors(errs)
    setBanner('')
    if (Object.keys(errs).length) {
      setBanner('Please fix the highlighted fields.')
      ;(e.currentTarget.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus()
      return
    }
    if (!tokenRef.current) {
      start()
      setBanner('Please wait a moment for the security check to finish, then press Send again.')
      return
    }
    setStatus('sending')
    try {
      const r = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, website: raw.website ?? '', turnstileToken: tokenRef.current }),
      })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: FieldErrors }
      if (r.ok && j.ok) {
        window.location.assign('/thank-you')
        return
      }
      if (j.fields) setErrors(j.fields)
      setBanner(
        j.error === 'rate_limited'
          ? 'Too many requests from your network. Please try again in an hour, or message us on WhatsApp.'
          : j.error === 'bot_check_failed'
            ? 'The security check did not pass. Please try again.'
            : 'Sorry, we could not send this. Please try again or message us on WhatsApp.',
      )
      window.turnstile?.reset(widgetRef.current)
      tokenRef.current = ''
      setStatus('error')
    } catch {
      setBanner('You seem to be offline. Please reconnect and try again, or message us on WhatsApp.')
      setStatus('error')
    }
  }

  const f = (n: keyof FieldErrors) => ({
    id: `${uid}-${n}`,
    name: n,
    'aria-invalid': errors[n] ? ('true' as const) : undefined,
    'aria-describedby': errors[n] ? `${uid}-${n}-e` : undefined,
  })
  const err = (n: keyof FieldErrors) =>
    errors[n] ? (
      <p className="field-error" id={`${uid}-${n}-e`}>
        {errors[n]}
      </p>
    ) : null
  const appt = kind === 'appointment'

  return (
    <form className="form" id={id} onSubmit={onSubmit} onFocus={start} onPointerEnter={start} noValidate>
      <div className="form-grid">
        <div className="field">
          <label htmlFor={`${uid}-name`}>Your name</label>
          <input {...f('name')} type="text" autoComplete="name" required placeholder="Enter your name" />
          {err('name')}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-email`}>Your e-mail</label>
          <input {...f('email')} type="email" autoComplete="email" required placeholder="Enter your e-mail" />
          {err('email')}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-phone`}>Your phone number</label>
          <input {...f('phone')} type="tel" autoComplete="tel" inputMode="tel" required placeholder="Enter your phone number" />
          {err('phone')}
        </div>
        <div className="field">
          <label htmlFor={`${uid}-institute`}>Your institute name</label>
          <input {...f('institute')} type="text" autoComplete="organization" required={appt} placeholder="Your institute name" />
          {err('institute')}
        </div>
      </div>

      <fieldset className="field radios">
        <legend>I am</legend>
        {ROLES.map((r) => (
          <label key={r} className="radio">
            <input type="radio" name="role" value={r} /> {r}
          </label>
        ))}
        {err('role')}
      </fieldset>

      {appt && (
        <div className="form-grid">
          <div className="field">
            <label htmlFor={`${uid}-preferredDate`}>Preferred date</label>
            <input {...f('preferredDate')} type="date" min={today || undefined} />
            {err('preferredDate')}
          </div>
          <div className="field">
            <label htmlFor={`${uid}-preferredSlot`}>Preferred time of day</label>
            <select {...f('preferredSlot')} defaultValue="">
              <option value="">No preference</option>
              {SLOTS.map((s) => (
                <option key={s} value={s}>
                  {s[0]!.toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
            {err('preferredSlot')}
          </div>
          <div className="field">
            <label htmlFor={`${uid}-mode`}>Mode</label>
            <select {...f('mode')} defaultValue="">
              <option value="">No preference</option>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            {err('mode')}
          </div>
        </div>
      )}

      <div className="field">
        <label htmlFor={`${uid}-message`}>{appt ? 'Anything we should know?' : 'Leave a comment here'}</label>
        <textarea {...f('message')} rows={4} maxLength={2000} />
        {err('message')}
      </div>

      {/* Honeypot: hidden from people and assistive tech. Bots fill it. */}
      <div className="hp" aria-hidden="true">
        <label>
          Leave this empty <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="field consent">
        <label className="radio">
          <input {...f('consent')} type="checkbox" />
          <span>
            I agree that Rajat Sir may contact me about this request and store these details as described in the{' '}
            <a href="/privacy">privacy notice</a>.
          </span>
        </label>
        {err('consent')}
      </div>

      <div ref={boxRef} className="turnstile" />

      <p className={banner ? 'banner' : 'banner empty'} role="status" aria-live="polite">
        {banner}
      </p>
      <button className="btn btn-primary" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending…' : appt ? 'Request appointment' : 'Send'}
      </button>
    </form>
  )
}

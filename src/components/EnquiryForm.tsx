/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the college enquiry / appointment form. 1.4.6 (audit F03): adds the required "I confirm I am 18 or older" tick box.
 */
import { useEffect, useState } from 'react'
import { MODES, ROLES, SLOTS, normalise, validateEnquiry, type EnquiryKind, type FieldErrors } from '../shared/enquiry'
import { newerVersionNotice } from '../shared/booking'
import { CONTACT } from '../content/site'
import { useVerifiedEmail } from '../lib/session'
import { VerifyEmail } from './VerifyEmail'

/** College enquiry / appointment form. The e-mail must be verified first (6-digit code or sign-in link). */
export function EnquiryForm({ kind, id }: { kind: EnquiryKind; id: string }) {
  const uid = id // fixed ids (enquiry / appointment): each island is hydrated on its own
  const { email, setEmail } = useVerifiedEmail()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle')
  const [banner, setBanner] = useState('')
  const [today, setToday] = useState('') // set after mount so server and browser markup match
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), [])

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget // kept: the event is gone after the first await
    const fd = new FormData(formEl)
    const raw = Object.fromEntries(fd.entries()) as Record<string, unknown>
    raw.kind = kind
    raw.email = email
    raw.consent = fd.get('consent') === 'on'
    raw.adult = fd.get('adult') === 'on' // "I confirm I am 18 or older" (1.4.6)
    const v = normalise(raw)
    const errs = validateEnquiry(v)
    setErrors(errs)
    setBanner('')
    if (Object.keys(errs).length) {
      setBanner('Please fix the highlighted fields.')
      ;(e.currentTarget.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus()
      return
    }
    setStatus('sending')
    try {
      const r = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, website: raw.website ?? '' }),
      })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: FieldErrors; version?: string; owner_alerted?: boolean }
      // A newer release than this page: ask for a reload (same rule as the booking form).
      const stale = newerVersionNotice(j.version)
      if (r.ok && j.ok) {
        // Only an answer that says the mail service accepted the message may reach the thank-you page (it says the message was handed to the mail service).
        // A filled honeypot answer has no such flag, so it never reaches that page (audit P09-B9 m-1).
        if (j.owner_alerted === true) {
          window.location.assign('/thank-you')
          return
        }
        if (j.owner_alerted === false) {
          // Saved: clear the form, so a second press does not send the same enquiry again by accident (a new enquiry needs new text).
          formEl.reset()
          setBanner(`Your enquiry is saved and the form is cleared. Please also write to Rajat Sir on WhatsApp (${CONTACT.phoneDisplay}) or by e-mail (${CONTACT.email}).`)
        } else {
          setBanner('Sorry, we could not send this. Please try again, or write to us by e-mail.')
        }
        setStatus('idle')
        return
      }
      if (j.fields) setErrors(j.fields)
      setBanner(
        j.error === 'too_many_today'
          ? 'This e-mail address has sent the maximum of five enquiries in the last 24 hours. Please write to Rajat Sir on WhatsApp or by e-mail instead.'
          : j.error === 'rate_limited'
          ? 'Too many requests from your network for now. Please try again later, or write to us by e-mail.'
          : j.error === 'email_not_verified'
            ? 'Please verify your e-mail address again.'
            : 'Sorry, we could not send this. Please try again, or write to us by e-mail.',
      )
      if (stale) setBanner(stale) // shown last, so the reload notice is not replaced by the generic message
      if (j.error === 'email_not_verified') setEmail(null)
      setStatus('error')
    } catch {
      setBanner('You seem to be offline. Please reconnect and try again.')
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
    <div id={id}>
      <VerifyEmail email={email} onVerified={setEmail} idp={`${id}-v`} next="contact" />
      <form className="form" onSubmit={onSubmit} noValidate hidden={!email}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor={`${uid}-name`}>Your name</label>
            <input {...f('name')} type="text" autoComplete="name" required placeholder="Enter your name" />
            {err('name')}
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
              I agree that Rajat Sir may contact me about this request and store these details as described in the <a href="/privacy">privacy notice</a>.
            </span>
          </label>
          {err('consent')}
        </div>

        <div className="field consent">
          <label className="radio">
            <input {...f('adult')} type="checkbox" />
            <span>I confirm I am 18 or older</span>
          </label>
          {err('adult')}
        </div>

        <p className={banner ? 'banner' : 'banner empty'} role="status" aria-live="polite">
          {banner}
        </p>
        <button className="btn btn-primary" type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : appt ? 'Request appointment' : 'Send'}
        </button>
      </form>
    </div>
  )
}

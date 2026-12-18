/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the booking calendar and form of the one-page home. A visitor picks a free day, verifies an e-mail, gives name, mobile and project line,
 * confirms they are 18 or older, and sends a request for the 1st discussion. The request is saved; a call is promised only when the owner's alert went out. No price and no payment appear here.
 * 1.4.6 (audit P09-A1): a neutral message when the answer was lost (F02), the 18-or-older tick box (F03), and a fallback if the form cannot load (F07, in main.tsx).
 */
import { useEffect, useState } from 'react'
import { OPEN_SLOT, SLOTS, newerVersionNotice, normaliseBooking, prettyDate, validateBooking, type BookingErrors, type DaySlot } from '../shared/booking'
import { useVerifiedEmail } from '../lib/session'
import { VerifyEmail } from './VerifyEmail'
import { CONTACT } from '../content/site'

interface Day {
  date: string
  slots: DaySlot[]
}
interface Done {
  ref: string
  date: string
  /** true only when the server really sent the confirmation e-mail (the mail switch is on and the send worked) */
  mailed: boolean
  email: string
  /** true when this was a retry and the project line differed: the saved booking was not changed */
  purposeNotSaved: boolean
  /** true only when the owner's alert really went out. The page promises a call only then. */
  ownerAlerted: boolean
  /** true when this answer is the same booking sent again (a lost answer): no new alert, so no new promise either. */
  again: boolean
}

const MONTH = (d: string) => prettyDate(d).split(' ').slice(2, 3)[0] // "Nov"
const WEEKDAY = (d: string) => prettyDate(d).split(',')[0]
const DAYNUM = (d: string) => String(Number(d.slice(8)))

/** The 1st discussion (30 minutes): pick one of the 31 days, see the four slots, leave four details. No agree box. */
export function CallBooking() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [date, setDate] = useState('')
  const [errors, setErrors] = useState<BookingErrors>({})
  const [banner, setBanner] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  // The e-mail must be verified in this browser before a booking is sent (the server checks the same cookie).
  const { email: verified, setEmail: setVerified } = useVerifiedEmail()

  async function load() {
    try {
      const r = await fetch('/api/booking', { headers: { Accept: 'application/json' } })
      const j = (await r.json()) as { ok?: boolean; days?: Day[]; version?: string }
      if (!r.ok || !j.ok || !j.days) throw new Error('load')
      // A newer release is live than the page the visitor has open: ask for a reload before booking.
      const stale = newerVersionNotice(j.version)
      if (stale) setBanner(stale)
      setDays(j.days)
      setLoadError(false)
      setDate((cur) => cur || j.days!.find((d) => d.slots.some((s) => s.state === 'available'))?.date || '')
    } catch {
      setLoadError(true)
    }
  }
  useEffect(() => {
    void load()
  }, [])

  const day = days?.find((d) => d.date === date)
  const open = day?.slots.find((s) => s.key === OPEN_SLOT)?.state === 'available'

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const raw = Object.fromEntries(fd.entries()) as Record<string, unknown>
    raw.date = date
    raw.slot = OPEN_SLOT
    // The tick box sends "on" when ticked and nothing when not; normaliseBooking turns that into true or false.
    const v = normaliseBooking(raw)
    const errs = validateBooking(v, new Date())
    setErrors(errs)
    setBanner('')
    if (Object.keys(errs).length) {
      setBanner('Please fix the highlighted boxes.')
      return
    }
    if (!verified) {
      setBanner('Please verify your e-mail first (step 2).')
      return
    }
    setSending(true)
    try {
      const r = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, website: raw.website ?? '' }),
      })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; ref?: string; mailed?: boolean; error?: string; fields?: BookingErrors; version?: string; purpose_not_saved?: boolean; owner_alerted?: boolean; again?: boolean }
      // Same check on every answer: a newer release than this page means the page should be reloaded.
      const stale = newerVersionNotice(j.version)
      if (stale) setBanner(stale)
      if (r.ok && j.ok && j.ref) {
        setDone({ ref: j.ref, date: v.date, mailed: j.mailed === true, email: v.email, purposeNotSaved: j.purpose_not_saved === true, ownerAlerted: j.owner_alerted === true, again: j.again === true })
        window.scrollTo({ top: document.getElementById('book')?.offsetTop ?? 0 })
      } else if (j.error === 'slot_taken') {
        setBanner('Sorry, that day was just taken by someone else. Please pick another day.')
        await load()
      } else if (j.error === 'try_again') {
        // We cannot tell whether this slot is taken, so we do not say it is. The visitor can check the calendar again.
        setBanner('We could not confirm this request. Please refresh the calendar and check the day again. If it still does not work, write to Rajat Sir on WhatsApp.')
        await load()
      } else if (j.error === 'email-not-verified') {
        setVerified(null)
        setBanner('Please verify the e-mail address you are booking with (step 2), then press the button again.')
      } else if (j.error === 'too_many_open') {
        setBanner('This e-mail address already has two open bookings. To book another day, write to Rajat Sir on WhatsApp or by e-mail.')
      } else if (j.error === 'rate_limited') setBanner('We cannot take more requests for now, from your connection or in total. Please try again later, or write to Rajat Sir on WhatsApp.')
      else if (j.fields) setErrors(j.fields)
      else setBanner('Something went wrong. Please try again in a minute.')
    } catch {
      setBanner('The server could not be reached. Please check your internet and try again.')
    } finally {
      setSending(false)
    }
  }

  if (done) {
    return (
      <div className="card block confirm" role="status" aria-live="polite">
        <h3>Thank you. Your booking request is received.</h3>
        <p className="lead">
          <b>{prettyDate(done.date)}</b>, <b>11:00 to 11:30 AM</b> (India time, IST).
        </p>
        <p>Your booking number is <b>{done.ref}</b>.</p>
        {done.again ? (
          <p>This request was already received under this booking number. To change it, write to Rajat Sir on WhatsApp with your booking number.</p>
        ) : done.ownerAlerted ? (
          <p>Rajat Sir will call you on the mobile number you gave, so please keep your phone with you at that time.</p>
        ) : (
          // Plain words for the visitor: no internal wording. The contacts are the ones already on this page.
          <p>
            Your request is saved. Please also write to Rajat Sir with your booking number, on WhatsApp ({CONTACT.phoneDisplay}) or by e-mail ({CONTACT.email}), so that he knows to expect your call.
          </p>
        )}
        {done.mailed ? <p>A confirmation is on its way to <b>{done.email}</b>.</p> : null}
        {done.purposeNotSaved ? <p>Your booking was already saved, so the project line you changed was not saved. To change it, write on WhatsApp with your booking number.</p> : null}
      </div>
    )
  }

  if (loadError) {
    return (
      <p className="banner" role="alert">
        The calendar could not be loaded. Please refresh the page, or write to Rajat Sir on WhatsApp from the footer.
      </p>
    )
  }
  if (!days) return <p className="small">Loading the calendar…</p>

  const fe = (n: keyof BookingErrors, id: string) =>
    errors[n] ? (
      <p className="field-error" id={`${id}-e`}>
        {errors[n]}
      </p>
    ) : null
  const fp = (n: keyof BookingErrors, id: string) => ({
    id,
    name: n,
    'aria-invalid': errors[n] ? ('true' as const) : undefined,
    'aria-describedby': errors[n] ? `${id}-e` : undefined,
  })

  return (
    <form className="form call" onSubmit={onSubmit} noValidate>
      <h3 id="pick-day">1. Pick a day</h3>
      <div className="days" role="group" aria-labelledby="pick-day">
        {days.map((d) => {
          const ok = d.slots.some((s) => s.state === 'available')
          return (
            <button
              key={d.date}
              type="button"
              className={'day' + (d.date === date ? ' on' : '')}
              aria-pressed={d.date === date}
              aria-label={`${prettyDate(d.date)}${ok ? '' : ', fully booked'}`}
              disabled={!ok}
              onClick={() => setDate(d.date)}
            >
              <span>{WEEKDAY(d.date)}</span>
              <b>{DAYNUM(d.date)}</b>
              <span>{MONTH(d.date)}</span>
            </button>
          )
        })}
      </div>

      <h3 id="pick-slot">The time</h3>
      <ul className="slots" aria-labelledby="pick-slot">
        {(day?.slots ?? SLOTS.map((s) => ({ ...s, state: 'booked' as const }))).map((s) => (
          <li key={s.key} className={s.state === 'available' ? 'slot open' : 'slot gone'}>
            {s.label}
            <b>{s.state === 'available' ? 'Available' : 'Not open for booking'}</b>
          </li>
        ))}
      </ul>
      {errors.date || errors.slot ? <p className="field-error">{errors.date ?? errors.slot}</p> : null}

      {verified ? null : <VerifyEmail email={null} onVerified={(e) => setVerified(e)} idp="cb-verify" next="book" heading="2. Verify your e-mail" />}
      <h3>3. Your details</h3>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="cb-name">Your name</label>
          <input {...fp('name', 'cb-name')} type="text" autoComplete="name" required />
          {fe('name', 'cb-name')}
        </div>
        <div className="field">
          <label htmlFor="cb-mobile">Your mobile number</label>
          <input {...fp('mobile', 'cb-mobile')} type="tel" autoComplete="tel" inputMode="tel" required />
          {fe('mobile', 'cb-mobile')}
        </div>
        <div className="field">
          <label htmlFor="cb-email">Your e-mail</label>
          <input {...fp('email', 'cb-email')} type="email" autoComplete="email" required />
          {fe('email', 'cb-email')}
        </div>
      </div>
      <div className="field">
        <label htmlFor="cb-purpose">What is your project about? (optional)</label>
        <input {...fp('purpose', 'cb-purpose')} type="text" maxLength={200} />
      </div>
      <div className="field consent">
        <label className="radio" htmlFor="cb-adult">
          <input {...fp('adult', 'cb-adult')} type="checkbox" />
          <span>I confirm I am 18 or older</span>
        </label>
        {fe('adult', 'cb-adult')}
      </div>
      <div className="hp" aria-hidden="true">
        <label>
          Leave this empty <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className={banner ? 'banner' : 'banner empty'} role="status" aria-live="polite">
        {banner}
      </p>
      <button className="btn btn-primary big" type="submit" disabled={sending || !open || !verified}>
        {sending ? 'Booking…' : !verified ? 'Verify your e-mail first (step 2)' : open ? 'Book my 1st discussion' : 'Please pick an available day'}
      </button>
      <p className="small">These details are used to reach you about this discussion. To limit misuse, requests are counted per e-mail address and per connection address, as in the <a href="/privacy">privacy notice</a>. The <a href="/terms">terms</a> apply to your booking.</p>
    </form>
  )
}

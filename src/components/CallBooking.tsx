// RAJATSIR | step 11 of the new-work plan | 2026-12-31: the mobile number has a country code list, started on the visitor's country.
// RAJATSIR 1.7.12 | CHG-RAJATSIR-20261230-RSSTEPS | 2026-12-30: three short steps, next three open days first (RS-07, RS-08, A4-RS-01).
// RAJATSIR 1.7.11 | CHG-RAJATSIR-20261230-RSURGENT | 2026-12-30: typed details and the chosen day stay after a refresh (RS-02, RS-04, RS-06, RS-09).
// RAJATSIR 1.7.9 | CHG-RAJATSIR-20261229-CALLPROMISE | 2026-12-29: the call is promised only when the alert was sent.
// RAJATSIR 1.7.8 | CHG-RAJATSIR-20261229-SIGNIN | 2026-12-29: the e-mail sign-in box sits beside the booking form, never inside it.
// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
/**
 * Project: RAJATSIR (rajatsir-site) | Version: 1.4.5.1 | Change ID: CHG-P09-20261220-001 (PR 27, hotfix) | Date: 2026-12-20
 * Purpose: the booking calendar and form of the one-page home. A visitor picks a free day, verifies an e-mail, gives name, mobile and project line,
 * and sends a request for the 1st discussion. Rajat Sir then calls on the mobile number. No price and no payment appear here.
 * 1.5.0 (OD-12, 23 Dec 2026): the typed "What is your project about?" line is now a topic dropdown plus an optional note.
 * Both are joined into the same single `purpose` text the server already takes, so the request and the stored row keep their shape.
 */
import { useEffect, useState } from 'react'
import { OPEN_SLOT, SLOTS, normaliseBooking, prettyDate, validateBooking, type BookingErrors, type DaySlot } from '../shared/booking'
import { BOOKING_TOPICS, joinPurpose, noteMax, noteOver } from '../shared/topics'
import { COUNTRIES, DEFAULT_COUNTRY, composeMobile, countryFromTrace } from '../shared/phone'
import { useVerifiedEmail } from '../lib/session'
import { VerifyEmail } from './VerifyEmail'
import { DiscussionPay } from './DiscussionPay'
import { ShareButton } from './ShareButton'

interface Day {
  date: string
  slots: DaySlot[]
}
interface Done {
  ref: string
  date: string
  /** true only when the server really sent the confirmation e-mail (the mail switch is on and the send worked) */
  mailed: boolean
  /** true only when the owner alert really went out; the "will call you" promise is shown only then */
  alerted: boolean
  email: string
  /** the server already had this booking (the first answer was lost) */
  repeat: boolean
  /** true when the project line sent this time differs from the saved one, which stays */
  unchanged: boolean
}

const MONTH = (d: string) => prettyDate(d).split(' ').slice(2, 3)[0] // "Nov"
const WEEKDAY = (d: string) => prettyDate(d).split(',')[0]
const DAYNUM = (d: string) => String(Number(d.slice(8)))

// RS-02: what the visitor typed is kept in this browser tab only, so a refresh does not lose it. Closing the tab or booking clears it.
const DRAFT_KEY = 'rs-booking-draft'
type Draft = { date: string; name: string; mobile: string; email: string; topic: string; note: string; cc?: string }
const EMPTY_DRAFT: Draft = { date: '', name: '', mobile: '', email: '', topic: '', note: '' }

function readDraft(): Draft {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? '{}') as Partial<Draft>
    const out = { ...EMPTY_DRAFT }
    for (const k of Object.keys(out) as (keyof Draft)[]) if (typeof d[k] === 'string') out[k] = d[k]
    if (typeof d.cc === 'string') out.cc = d.cc // step 11: the chosen country code
    return out
  } catch {
    return { ...EMPTY_DRAFT } // storage blocked or damaged: the form simply starts empty
  }
}
function writeDraft(d: Draft | null) {
  try {
    if (d) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d))
    else sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    /* storage blocked: nothing is kept, booking still works */
  }
}

// RS-14: a calendar file made in the browser (11:00 to 11:30 India time is 05:30 to 06:00 UTC). Nothing is sent anywhere.
function calendarHref(date: string, ref: string) {
  const d = date.replaceAll('-', '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//rajatsir.com//booking//EN', 'BEGIN:VEVENT', `UID:${ref}@rajatsir.com`, `DTSTAMP:${d}T000000Z`, `DTSTART:${d}T053000Z`, `DTEND:${d}T060000Z`, 'SUMMARY:1st discussion with Rajat Sir', `DESCRIPTION:Booking number ${ref}. To change or cancel write to with@rajatsir.com`, 'END:VEVENT', 'END:VCALENDAR']
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(lines.join('\r\n'))
}

/** The 1st discussion (30 minutes): pick one of the 31 days, see the four slots, leave four details. No agree box. */
export function CallBooking() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [draft, setDraft] = useState<Draft>(readDraft)
  const { date, topic, note } = draft
  const set = (patch: Partial<Draft>) => setDraft((cur) => ({ ...cur, ...patch }))
  // Said out loud when the saved day has been taken meanwhile, so the day never changes without notice.
  const [dayNotice, setDayNotice] = useState('')
  const [errors, setErrors] = useState<BookingErrors>({})
  const [banner, setBanner] = useState('')
  const [sending, setSending] = useState(false)
  // RS-08: one short step on screen at a time. Answers live in the draft above, so Back and Next never lose them.
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [allDays, setAllDays] = useState(false)
  // A4-RS-01: after a choice the next step is brought into view. Not on first load, so the page does not jump.
  const [moved, setMoved] = useState(0)
  const go = (n: 1 | 2 | 3) => {
    setStep(n)
    setBanner('')
    setMoved((m) => m + 1)
  }
  useEffect(() => {
    if (moved) document.getElementById('book-step')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [moved])
  const [done, setDone] = useState<Done | null>(null)
  // Step 11: the list starts on the visitor's country (asked from this site's own Cloudflare address; nothing is stored), India when unknown.
  const [guess, setGuess] = useState('')
  useEffect(() => {
    fetch('/cdn-cgi/trace')
      .then((r) => (r.ok ? r.text() : ''))
      .then((t) => setGuess(countryFromTrace(t)))
      .catch(() => {})
  }, [])
  const country = draft.cc || guess || DEFAULT_COUNTRY
  // OD-12: the topic starts empty on purpose: a wrong topic picked for the visitor is worse than none.
  const over = noteOver(topic, note)
  // The e-mail must be verified in this browser before a booking is sent (the server checks the same cookie).
  const { email: verified, setEmail: setVerified } = useVerifiedEmail()

  useEffect(() => {
    if (!done) writeDraft(draft)
  }, [draft, done])
  // RS-06: the verified address fills the e-mail box, so it is not typed twice.
  useEffect(() => {
    if (!verified) return
    setDraft((cur) => ({ ...cur, email: verified })) // the server accepts only the verified address
    // Finishing the e-mail check moves on by itself.
    if (step === 2) go(3)
  }, [verified])

  // Log out clears the kept details, so the next person on a shared computer does not see them.
  useEffect(() => {
    const clear = () => {
      setDraft((cur) => ({ ...EMPTY_DRAFT, date: cur.date }))
      setStep(1)
    }
    window.addEventListener('rs-signed-out', clear)
    return () => window.removeEventListener('rs-signed-out', clear)
  }, [])

  async function load() {
    try {
      const r = await fetch('/api/booking', { headers: { Accept: 'application/json' } })
      const j = (await r.json()) as { ok?: boolean; days?: Day[] }
      if (!r.ok || !j.ok || !j.days) throw new Error('load')
      setDays(j.days)
      setLoadError(false)
      const free = j.days.filter((d) => d.slots.some((s) => s.state === 'available')).map((d) => d.date)
      setDraft((cur) => {
        if (free.includes(cur.date)) return cur
        if (cur.date) setDayNotice(free.length ? 'The day you picked before is no longer available, so another day is now picked. Please check it.' : 'The day you picked before is no longer available, and no other day is open at present.')
        return { ...cur, date: free[0] ?? '' }
      })
    } catch {
      setLoadError(true)
    }
  }
  useEffect(() => {
    void load()
  }, [])

  const day = days?.find((d) => d.date === date)
  const open = day?.slots.find((s) => s.key === OPEN_SLOT)?.state === 'available'
  const earliest = days?.find((d) => d.slots.some((s) => s.state === 'available'))?.date

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const raw = Object.fromEntries(fd.entries()) as Record<string, unknown>
    raw.date = date
    raw.slot = OPEN_SLOT
    // A note typed before the topic was picked may now be too long: hold the booking and say so, never cut the note silently.
    if (noteOver(String(raw.topic ?? ''), String(raw.note ?? '')) > 0) {
      setBanner('Please shorten your note (see the message under it).')
      return
    }
    raw.mobile = composeMobile(country, String(raw.mobile ?? ''))
    // OD-12: the topic dropdown and the optional note become the one project line the server has always stored ("Topic: note").
    raw.purpose = joinPurpose(String(raw.topic ?? ''), String(raw.note ?? ''))
    const v = normaliseBooking(raw)
    const errs = validateBooking(v, new Date())
    setErrors(errs)
    setBanner('')
    if (errs.date || errs.slot) setStep(1) // the message is on the first step, so show it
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
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; ref?: string; mailed?: boolean; alerted?: boolean; error?: string; fields?: BookingErrors; repeat?: boolean; purpose_unchanged?: boolean }
      if (r.ok && j.ok && j.ref) {
        writeDraft(null)
        setDone({ ref: j.ref, date: v.date, mailed: j.mailed === true, alerted: j.alerted === true, email: v.email, repeat: j.repeat === true, unchanged: j.purpose_unchanged === true })
        window.scrollTo({ top: document.getElementById('book')?.offsetTop ?? 0 })
      } else if (j.error === 'slot_taken') {
        setStep(1)
        setDayNotice('Sorry, that day was just taken by someone else. Please pick another day.')
        await load()
      } else if (j.error === 'email-not-verified') {
        setVerified(null)
        setBanner('Please verify the e-mail address you are booking with (step 2), then press the button again.')
        setStep(2)
      } else if (j.error === 'rate_limited') setBanner('Too many tries. Please try again later.')
      else if (j.fields) {
        setErrors(j.fields)
        if (j.fields.date || j.fields.slot) setStep(1)
      }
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
        {done.alerted ? (
          <p>Your booking number is <b>{done.ref}</b>. Rajat Sir will call you on the mobile number you gave, so please keep your phone with you at that time.</p>
        ) : (
          <p>Your booking number is <b>{done.ref}</b>. Your request is saved. To follow up, write to <a href="mailto:with@rajatsir.com">with@rajatsir.com</a> with the subject "Booking" and your booking number.</p>
        )}
        {/* No booking e-mail went out (the switch is off or the send failed): give the booker a way to follow up. */}
        {done.repeat ? <p>This booking was already saved, so nothing new was booked.{done.unchanged ? ' Your project line was not changed.' : ''}</p> : null}
        {done.mailed || done.repeat || !done.alerted ? null : <p>No confirmation e-mail was sent, so please note your booking number. If the call does not come at that time, write to <a href="mailto:with@rajatsir.com">with@rajatsir.com</a> with the subject "Booking" and your booking number.</p>}
        {done.mailed ? <p>A confirmation is on its way to <b>{done.email}</b>.</p> : null}
        <p className="cta">
          <a className="btn btn-ghost" href={calendarHref(done.date, done.ref)} download="rajat-sir-call.ics">Add to calendar</a>
          <button type="button" className="btn btn-ghost" onClick={() => window.print()}>Print or save booking slip</button>
          <a className="btn btn-ghost" href={`mailto:with@rajatsir.com?subject=${encodeURIComponent(`Booking ${done.ref}: change or cancel`)}`}>Change or cancel</a>
          <ShareButton />
        </p>
        {/* Shows nothing while payment is switched off (docs/DISCUSSION-PAYMENT.md). */}
        <DiscussionPay bookingRef={done.ref} email={done.email} />
      </div>
    )
  }

  if (loadError) {
    return (
      <p className="banner" role="alert">
        The calendar could not be loaded. Please refresh the page and try again.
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

  // RS-07: the next three open days first; the chosen day is always among those shown.
  const next3 = days.filter((d) => d.slots.some((s) => s.state === 'available')).slice(0, 3)
  const shown = allDays ? days : days.filter((d) => d.date === date || next3.includes(d))

  return (
    <div className="form call" id="book-step">
      {step > 1 ? (
        <p className="summary">
          <b>{date ? prettyDate(date) : 'No day picked'}</b>, 11:00 to 11:30 AM IST{' '}
          <button type="button" className="btn btn-ghost small" onClick={() => go(1)}>Change</button>
        </p>
      ) : null}
      <div hidden={step !== 1}>
      <h3 id="pick-day">1. Pick a day</h3>
      {earliest ? <p className="small">Earliest call: {prettyDate(earliest)}. There is a 4-week wait list.</p> : null}
      {dayNotice ? <p className="banner" role="status">{dayNotice}</p> : null}
      <div className="days" role="group" aria-labelledby="pick-day">
        {shown.map((d) => {
          const ok = d.slots.some((s) => s.state === 'available')
          return (
            <button
              key={d.date}
              type="button"
              className={'day' + (d.date === date ? ' on' : '')}
              aria-pressed={d.date === date}
              aria-label={`${prettyDate(d.date)}${ok ? '' : ', fully booked'}`}
              disabled={!ok}
              onClick={() => {
                set({ date: d.date })
                setDayNotice('')
                go(verified ? 3 : 2)
              }}
            >
              <span>{WEEKDAY(d.date)}</span>
              <b>{DAYNUM(d.date)}</b>
              <span>{MONTH(d.date)}</span>
            </button>
          )
        })}
      </div>
      {allDays ? null : (
        <p>
          <button type="button" className="btn btn-ghost small" onClick={() => setAllDays(true)}>More dates</button>
        </p>
      )}

      <h3 id="pick-slot">The time</h3>
      <ul className="slots" aria-labelledby="pick-slot">
        {(day?.slots ?? SLOTS.map((s) => ({ ...s, state: 'booked' as const }))).map((s) => (
          <li key={s.key} className={s.state === 'available' ? 'slot open' : 'slot gone'}>
            {s.label}
            <b>{s.state === 'available' ? 'Available' : 'For Existing Clients'}</b>
          </li>
        ))}
      </ul>
      {errors.date || errors.slot ? <p className="field-error">{errors.date ?? errors.slot}</p> : null}
      <p>
        <button type="button" className="btn btn-primary" disabled={!open} onClick={() => go(verified ? 3 : 2)}>Next</button>
      </p>
      </div>

      {/* The sign-in box has its own forms. A browser does not allow a form inside a form, so the booking form starts below it. */}
      <div hidden={step !== 2}>
      <h3>2. Verify your e-mail</h3>
      {verified ? <p className="small">Verified: {verified}</p> : null}
      {verified ? null : <VerifyEmail email={null} onVerified={(e) => setVerified(e)} idp="cb-verify" next="book" />}
      <p>
        <button type="button" className="btn btn-ghost" onClick={() => go(1)}>Back</button>{' '}
        <button type="button" className="btn btn-primary" disabled={!verified} onClick={() => go(3)}>Next</button>
      </p>
      </div>
      <form onSubmit={onSubmit} noValidate hidden={step !== 3}>
        <h3>3. Your details</h3>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="cb-name">Your name</label>
            <input {...fp('name', 'cb-name')} value={draft.name} onChange={(e) => set({ name: e.target.value })} type="text" autoComplete="name" required />
            {fe('name', 'cb-name')}
          </div>
          <div className="field">
            <label htmlFor="cb-mobile">Your mobile number</label>
            <div className="phone-row">
              <select aria-label="Country code of the mobile number" value={country} onChange={(e) => set({ cc: e.target.value })}>
                {COUNTRIES.map((c) => (
                  <option key={c.iso} value={c.iso}>
                    {c.name} +{c.dial}
                  </option>
                ))}
              </select>
              <input {...fp('mobile', 'cb-mobile')} value={draft.mobile} onChange={(e) => set({ mobile: e.target.value })} type="tel" autoComplete="tel" inputMode="tel" required />
            </div>
            {fe('mobile', 'cb-mobile')}
          </div>
          <div className="field">
            <label htmlFor="cb-email">Your e-mail</label>
            <input {...fp('email', 'cb-email')} value={draft.email} onChange={(e) => set({ email: e.target.value })} type="email" autoComplete="email" required />
            {fe('email', 'cb-email')}
          </div>
        </div>
        {/* OD-12 (owner rule S1, R2): pick a topic instead of typing it. Both boxes stay optional; no topic is chosen for the visitor. */}
        <div className="field">
          <label htmlFor="cb-topic">What is your 1st discussion about? (optional)</label>
          <select id="cb-topic" name="topic" value={topic} onChange={(e) => set({ topic: e.target.value })}>
            <option value="">Choose a topic</option>
            {BOOKING_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cb-note">A short note about your project (optional)</label>
          {/* The note is shortened by the topic's length, so topic and note together stay within the 200 characters the server keeps. */}
          {/* A browser does not shorten text already typed when the limit drops, so an over-long note stays visible with a message. */}
          <input
            id="cb-note"
            name="note"
            type="text"
            maxLength={noteMax(topic)}
            value={note}
            onChange={(e) => set({ note: e.target.value })}
            aria-invalid={over > 0 ? 'true' : undefined}
            aria-describedby={over > 0 ? 'cb-note-e' : undefined}
          />
          {over > 0 ? (
            <p className="field-error" id="cb-note-e">
              With this topic the note can have {noteMax(topic)} characters. Please remove {over} {over === 1 ? 'character' : 'characters'} before booking.
            </p>
          ) : null}
        </div>
        <div className="hp" aria-hidden="true">
          <label>
            Leave this empty <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <p className={banner ? 'banner' : 'banner empty'} role="status" aria-live="polite">
          {banner}
        </p>
        <button className="btn btn-primary big" type="submit" disabled={sending || !open || !verified || over > 0}>
          {sending ? 'Booking…' : !verified ? 'Verify your e-mail first (step 2)' : open ? `Book my 1st discussion on ${prettyDate(date)}` : 'Please pick an available day'}
        </button>
        <p>
          <button type="button" className="btn btn-ghost" onClick={() => go(2)}>Back</button>
        </p>
        <p className="small">
          <a href="/privacy">Privacy Notice</a> · <a href="/terms">Terms</a>
        </p>
      </form>
    </div>
  )
}

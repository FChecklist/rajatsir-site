import { useCallback, useEffect, useRef, useState } from 'react'
import { SITEKEY, loadTurnstile } from '../lib/turnstile'

type Phase = 'idle' | 'sending' | 'sent' | 'checking'

async function me(): Promise<string | null> {
  try {
    const r = await fetch('/api/auth/me', { cache: 'no-store' })
    return ((await r.json()) as { email: string | null }).email
  } catch {
    return null
  }
}

/** The signed-in e-mail (kept for up to a year in this browser). Renewed whenever the page is visited. */
export function useVerifiedEmail() {
  const [email, setEmail] = useState<string | null>(null)
  const refresh = useCallback(async () => setEmail(await me()), [])
  useEffect(() => {
    void refresh()
    const onFocus = () => void refresh() // the sign-in link may have been opened in another tab
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])
  return { email, refresh, setEmail }
}

const MESSAGES: Record<string, string> = {
  bad_email: 'Please type the full e-mail address, for example name@company.com.',
  rate_limited: 'Too many tries. Please wait an hour, or write to us.',
  bot_check_failed: 'The security check did not pass. Please try again.',
  mail_failed: 'We could not send the e-mail. Please try again in a minute.',
  wrong_code: 'That code is not right, or it has expired. Check the e-mail, or ask for a new one.',
  locked: 'Too many wrong tries. Please ask for a new code in a few minutes.',
}

export function VerifyEmail({ email, onVerified, next = 'book' }: { email: string | null; onVerified: (e: string | null) => void; next?: 'book' | 'contact' }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [typed, setTyped] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const boxRef = useRef<HTMLDivElement>(null)
  const token = useRef('')
  const widget = useRef<string | undefined>(undefined)
  const started = useRef(false)

  const startBot = () => {
    if (started.current) return
    started.current = true
    loadTurnstile()
      .then(() => {
        if (!boxRef.current || !window.turnstile) return
        widget.current = window.turnstile.render(boxRef.current, {
          sitekey: SITEKEY,
          appearance: 'interaction-only',
          callback: (t: string) => (token.current = t),
          'expired-callback': () => (token.current = ''),
        })
      })
      .catch(() => setMsg('The security check could not load. Please check your connection and try again.'))
  }

  // While the "we sent you an e-mail" box is open, notice a sign-in done through the link (it may open in another tab).
  useEffect(() => {
    if (phase !== 'sent') return
    const t = setInterval(async () => {
      const e = await me()
      if (e) onVerified(e)
    }, 3000)
    return () => clearInterval(t)
  }, [phase, onVerified])

  async function send(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const website = String(new FormData(ev.currentTarget).get('website') ?? '')
    setMsg('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(typed.trim())) return setMsg(MESSAGES.bad_email!)
    if (!token.current) {
      startBot()
      return setMsg('Please wait a moment for the security check, then press the button again.')
    }
    setPhase('sending')
    try {
      const r = await fetch('/api/auth/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: typed.trim(), turnstileToken: token.current, next, website }),
      })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string }
      if (r.ok && j.ok) return setPhase('sent')
      setMsg(MESSAGES[j.error ?? ''] ?? 'Something went wrong. Please try again.')
      window.turnstile?.reset(widget.current)
      token.current = ''
      setPhase('idle')
    } catch {
      setMsg('We could not reach the service. Please check your internet and try again.')
      setPhase('idle')
    }
  }

  async function check(ev: React.FormEvent) {
    ev.preventDefault()
    setMsg('')
    setPhase('checking')
    try {
      const r = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: typed.trim(), code: code.trim() }),
      })
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; email?: string; error?: string }
      if (r.ok && j.ok && j.email) return onVerified(j.email)
      setMsg(MESSAGES[j.error ?? ''] ?? 'That did not work. Please try again.')
    } catch {
      setMsg('We could not reach the service. Please check your internet and try again.')
    }
    setPhase('sent')
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    onVerified(null)
    setPhase('idle')
    setCode('')
  }

  if (email) {
    return (
      <div className="verified" role="status">
        <span aria-hidden="true">✓</span> E-mail verified: <b>{email}</b>{' '}
        <button type="button" className="linklike" onClick={signOut}>
          Use another e-mail
        </button>
      </div>
    )
  }

  return (
    <div className="verify" onFocus={startBot} onPointerEnter={startBot}>
      <h3>First, verify your e-mail</h3>
      {phase === 'sent' || phase === 'checking' ? (
        <form onSubmit={check} noValidate>
          <p>
            We sent an e-mail to <b>{typed}</b>. Do <b>either</b> one:
          </p>
          <ol>
            <li>
              Type the <b>6-digit code</b> from the e-mail:
              <div className="code-row">
                <label className="sr" htmlFor="vcode">
                  6-digit code
                </label>
                <input id="vcode" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" />
                <button className="btn btn-primary" type="submit" disabled={code.length !== 6 || phase === 'checking'}>
                  {phase === 'checking' ? 'Checking…' : 'Verify'}
                </button>
              </div>
            </li>
            <li>
              Or open the <b>sign-in link</b> in the same e-mail. This page will notice.
            </li>
          </ol>
          <button type="button" className="linklike" onClick={() => { setPhase('idle'); setCode(''); setMsg('') }}>
            Wrong e-mail, or send a new code
          </button>
        </form>
      ) : (
        <form onSubmit={send} noValidate>
          <p>We e-mail you a 6-digit code and a sign-in link. Use either one. It keeps you signed in on this device.</p>
          <label htmlFor="vemail">Your e-mail</label>
          <input id="vemail" type="email" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="email" inputMode="email" autoCapitalize="off" spellCheck={false} placeholder="your e-mail" maxLength={150} />
          <div className="hp" aria-hidden="true">
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <div ref={boxRef} className="turnstile" />
          <button className="btn btn-primary" type="submit" disabled={phase === 'sending'}>
            {phase === 'sending' ? 'Sending…' : 'E-mail me the code'}
          </button>
        </form>
      )}
      <p className={msg ? 'banner' : 'banner empty'} role="alert">
        {msg}
      </p>
    </div>
  )
}

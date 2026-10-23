import { useState, type ReactNode } from 'react'
import { NAV, PHONES, SOCIAL, SITE, waLink, type PhoneKind } from '../content/site'
import { Img } from './Img'

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path fill="currentColor" d={d} />
    </svg>
  )
}
const WA_PATH =
  'M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24s8.24 3.7 8.24 8.24-3.7 8.24-8.25 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.07-.1-.23-.16-.48-.28z'

export function Layout({ phone, children, path }: { phone: PhoneKind; children: ReactNode; path: string }) {
  const [open, setOpen] = useState(false)
  const p = PHONES[phone]
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="wrap bar">
          <a className="logo" href="/" aria-label="Rajat Sir, home">
            <Img name="logo" alt="Rajat Sir" priority sizes="167px" />
          </a>
          <button className="menu-btn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen((o) => !o)}>
            <span className="sr">Menu</span>
            <span aria-hidden="true" className="burger" />
          </button>
          <nav id="nav" className={open ? 'nav open' : 'nav'} aria-label="Main">
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} aria-current={path === n.href ? 'page' : undefined}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
            <a className="btn btn-wa" href={waLink(phone)} rel="noopener">
              <Icon d={WA_PATH} /> WhatsApp : {p.short}
            </a>
          </nav>
        </div>
      </header>

      <main id="main">{children}</main>

      <footer className="site-footer">
        <div className="wrap foot-grid">
          <div>
            <Img name="logo" alt="Rajat Sir" sizes="167px" className="foot-logo" />
            <p>
              Rajat Sir, is an internationally renowned mentor, teacher and a consultant with real life practical industry experience of 25+
              years.
            </p>
          </div>
          <div>
            <h2>Contact</h2>
            <p>
              <a href={waLink(phone)} rel="noopener">
                Whatsapp : {p.short}
              </a>
            </p>
            <h2>Follow Us</h2>
            <ul className="social">
              {SOCIAL.map((s) => (
                <li key={s.label}>
                  <a href={s.href} rel="noopener noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Quick Links</h2>
            <ul className="plain">
              <li>
                <a href="/about">About Rajat Sir</a>
              </li>
              <li>
                <a href="/contact">Contact Us</a>
              </li>
              <li>
                <a href="/appointment">Book an appointment</a>
              </li>
              <li>
                <a href="/privacy">Privacy</a>
              </li>
            </ul>
          </div>
        </div>
        <p className="wrap copy">© {SITE.name}</p>
      </footer>

      <a className="wa-fab" href={waLink(phone)} rel="noopener" aria-label={`WhatsApp ${p.display}`}>
        <Icon d={WA_PATH} />
      </a>
      <a className="enq-tab" href="/contact#enquiry">
        Enquiry Now
      </a>
    </>
  )
}

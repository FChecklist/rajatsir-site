import { useState, type ReactNode } from 'react'
import { CONTACT, ITS, NAV, SOCIAL } from '../content/site'
import { Island } from './Island'

export function SiteHeader({ path }: { path: string }) {
  const [open, setOpen] = useState(false)
  return (
      <header className="site-header">
        <div className="wrap bar">
          <a className="brand" href="/" aria-label="Rajat Sir, Startup Coach, home">
            <img src="/logo-mark.svg" alt="" width="38" height="38" />
            <span>
              Rajat Sir<small>Startup Coach</small>
            </span>
          </a>
          <button className="menu-btn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen((o) => !o)}>
            <span className="sr">Menu</span>
            <span aria-hidden="true" className="burger" />
          </button>
          <nav id="nav" className={open ? 'nav open' : 'nav'} aria-label="Main" onClick={() => setOpen(false)}>
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} aria-current={path === n.href ? 'page' : undefined}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
            <a className="btn btn-primary small" href="/#book">
              Book your seat
            </a>
          </nav>
        </div>
      </header>
  )
}

export function Layout({ children, path }: { children: ReactNode; path: string }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Island name="header" props={{ path }}>
        <SiteHeader path={path} />
      </Island>

      <main id="main">{children}</main>

      <footer className="uf" aria-label="Site footer">
        <div className="wrap">
          <div className="ufg">
            <div>
              <p className="ufb">Rajat Sir, Startup Coach</p>
              <p>A 12-step startup programme, and a practical success workshop for colleges.</p>
              <p>A product of IT Services by Rajat Agarwal.</p>
              <p>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                <br />
                <a href={`tel:${CONTACT.phoneTel}`}>{CONTACT.phoneDisplay}</a>
              </p>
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
              <p className="uft">Explore</p>
              <ul>
                <li><a href="/#founders">For founders</a></li>
                <li><a href="/#colleges">For colleges</a></li>
                <li><a href="/#about">About</a></li>
                <li><a href="/pricing">Pricing</a></li>
              </ul>
            </div>
            <div>
              <p className="uft">Legal</p>
              <ul>
                <li><a href="/terms">Terms</a></li>
                <li><a href="/legal-position">Legal position</a></li>
                <li><a href="/privacy">Privacy</a></li>
                <li><a href={`${ITS}/policies/startup-coach/`}>Refund policy</a></li>
                <li><a href={`${ITS}/shipping/`}>Shipping and delivery</a></li>
              </ul>
            </div>
            <div>
              <p className="uft">Help</p>
              <ul>
                <li><a href={`${ITS}/about/`}>About</a></li>
                <li><a href={`${ITS}/contact/`}>Contact and grievance</a></li>
              </ul>
              <p className="uft pay-t">Payments</p>
              <p>Safe online payment through Razorpay.</p>
              <a className="btn btn-primary small" href={`${ITS}/paytest/?from=COA`}>
                Test a payment (Rs 1)
              </a>
            </div>
          </div>
          <div className="ufl">
            <p>
              <a href={ITS} target="_blank" rel="noopener">IT Services by Rajat Agarwal</a> is the trade name of Rajat Agarwal, an individual running a sole proprietorship in India. B-1105, Shipra Krishna Vista, Indirapuram, Ghaziabad, Uttar Pradesh, 201014, India. GST is not charged. Payments are collected by IT Services by Rajat Agarwal.
            </p>
            <p>© 2026 Rajat Agarwal. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </>
  )
}

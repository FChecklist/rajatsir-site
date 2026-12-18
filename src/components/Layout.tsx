/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the page header, footer and navigation. 1.4.6: the footer does not say 'released' for a release that is not deployed yet (audit P09-B2 m9).
 */
import type { ReactNode } from 'react'
import { CONTACT, ITS, NAV, SOCIAL } from '../content/site'
import versionInfo from '../../public/version.json'

/** "2026-12-02" -> "2 Dec 2026". Read from public/version.json so the footer can never disagree with /version.json. */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const releasedOn = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : iso
}

/** Static markup: the mobile menu is toggled by a few lines of plain DOM code in main.tsx, so the header needs no framework. */
export function SiteHeader({ path }: { path: string }) {
  return (
      <header className="site-header">
        <div className="wrap bar">
          <a className="brand" href="/" aria-label="Rajat Sir, Startup Coach, home">
            <img src="/logo-mark.svg" alt="" width="38" height="38" />
            <span>
              Rajat Sir<small>Startup Coach</small>
            </span>
          </a>
          <button className="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="nav" type="button">
            <span className="sr">Menu</span>
            <span aria-hidden="true" className="burger" />
          </button>
          <nav id="nav" className="nav" aria-label="Main">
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
              Book your 1st discussion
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
      <SiteHeader path={path} />

      <main id="main">{children}</main>

      <footer className="uf" aria-label="Site footer">
        <div className="wrap">
          <div className="ufg">
            <div>
              <p className="ufb">Rajat Sir, Startup Coach</p>
              <p>Startup coaching by Rajat Sir.</p>
              <p>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                <br />
                <a href={CONTACT.whatsappHref} target="_blank" rel="noopener">{CONTACT.phoneDisplay}</a>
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
                {NAV.map((n) => (
                  <li key={n.href}><a href={n.href}>{n.label}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="uft">Legal</p>
              <ul>
                <li><a href="/terms">Terms</a></li>
                <li><a href="/legal-position">Legal position</a></li>
                <li><a href="/privacy">Privacy</a></li>
                <li><a href={`${ITS}/shipping/`}>Shipping and delivery</a></li>
              </ul>
            </div>
            <div>
              <p className="uft">Help</p>
              <ul>
                <li><a href={`${ITS}/about/`}>About</a></li>
                <li><a href={`${ITS}/contact/`}>Contact and grievance</a></li>
              </ul>

            </div>
          </div>
          <div className="ufl">
            <p>
              <a href={ITS} target="_blank" rel="noopener">IT Services by Rajat Agarwal</a> is the trade name of Rajat Agarwal, an individual running a sole proprietorship, India.
            </p>
            <p>© 2026 Rajat Agarwal. All rights reserved.</p>
            <p className="ver">
              <a href="/version.json">Version {versionInfo.version}, {/^\d{4}-/.test(versionInfo.released) ? `released ${releasedOn(versionInfo.released)}` : versionInfo.released}</a>
            </p>
          </div>
        </div>
      </footer>
    </>
  )
}

/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the thank-you page after an enquiry. 1.4.6: says only that the message is saved and handed to the mail service (no promise of a reply).
 */
import legalPosition from '../../legal/legal-position.frag.html?raw'
import privacy from '../../legal/privacy.frag.html?raw'
import terms from '../../legal/terms.frag.html?raw'
import { CONTACT, ITS, SITE } from '../content/site'

// The legal texts are trusted, reviewed files kept in the repository (legal/*.frag.html).
const fill = (html: string) =>
  html
    .replace(/href="\/(terms|privacy|legal-position)\.html"/g, 'href="/$1"') // clean URLs on this site
    .replace(/\{\{(\w+)\}\}/g, (_, k: string) => ({ ITS, SITE: SITE.origin, PHONE_DISPLAY: CONTACT.phoneDisplay, APP: 'https://proof-forge.pages.dev' })[k] ?? '')

function Legal({ html }: { html: string }) {
  return (
    <section className="section">
      <div className="wrap legaldoc" dangerouslySetInnerHTML={{ __html: fill(html) }} />
    </section>
  )
}
export const Terms = () => <Legal html={terms} />
export const Privacy = () => <Legal html={privacy} />
export const LegalPosition = () => <Legal html={legalPosition} />

export function ThankYou() {
  return (
    <section className="section">
      <div className="wrap narrow center">
        <h1>Thank you</h1>
        <p className="lead">Your message is saved, and it has been handed to the mail service for Rajat Sir.</p>
        <p>
          <a className="btn btn-primary" href="/">
            Back to home
          </a>
        </p>
      </div>
    </section>
  )
}

export function NotFound() {
  return (
    <section className="section">
      <div className="wrap narrow center">
        <h1>That page is not here</h1>
        <p className="lead">Please go back to the home page or book your 1st discussion.</p>
        <p>
          <a className="btn btn-primary" href="/">
            Home
          </a>{' '}
          <a className="btn btn-ghost" href="/#book">
            Book your 1st discussion
          </a>
        </p>
      </div>
    </section>
  )
}

export function Offline() {
  return (
    <section className="section">
      <div className="wrap narrow center">
        <h1>You are offline</h1>
        <p className="lead">Please check your internet connection and try again. Pages you have already opened still open without internet. Booking and e-mail sign-in need internet.</p>
        <p>
          <a className="btn btn-primary" href="/">
            Home
          </a>
        </p>
      </div>
    </section>
  )
}

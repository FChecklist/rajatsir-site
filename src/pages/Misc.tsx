/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the thank-you page. Anyone can open it, so it says only what is true then: a message sent on this site is saved.
 */
// The Terms, Privacy Notice and Legal Position drafts are not routed (1.4.6): they wait for owner and lawyer approval.

export function ThankYou() {
  return (
    <section className="section">
      <div className="wrap narrow center">
        <h1>Thank you</h1>
        <p className="lead">If you sent a message on this site, it is saved.</p>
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

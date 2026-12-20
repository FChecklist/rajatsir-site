// The Terms, Legal Position and Privacy drafts are NOT served (not approved by the owner or a lawyer).
// Their texts stay in legal/ as draft files; nothing in src/ imports them. See legal/README.md.

export function ThankYou() {
  return (
    <section className="section">
      <div className="wrap narrow center">
        <h1>Thank you</h1>
        <p className="lead">If you sent a request from this site, it was received.</p>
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

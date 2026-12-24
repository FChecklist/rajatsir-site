// The approved Terms and Privacy Notice are in Legal.tsx. The old drafts in legal/ (including the Legal Position) are not served.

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
        <p className="lead">Please go back to the home page.</p>
        <p>
          <a className="btn btn-primary" href="/">
            Home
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

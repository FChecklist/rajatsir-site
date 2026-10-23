import { EnquiryForm } from '../components/EnquiryForm'
import { waLink } from '../content/site'

export function Appointment() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Book an appointment</h1>
          <p className="lead">Tell us about your institute and when you would like to talk about a campus workshop.</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap narrow">
          <div className="form-card">
            <EnquiryForm kind="appointment" id="appointment" />
          </div>
          <p>
            Prefer to chat now?{' '}
            <a href={waLink('brochure')} rel="noopener">
              Message Rajat Sir on WhatsApp
            </a>
            .
          </p>
        </div>
      </section>
    </>
  )
}

export function ThankYou() {
  return (
    <section className="section">
      <div className="wrap narrow center">
        <h1>Thank you</h1>
        <p className="lead">Your message has reached Rajat Sir. We will get back to you soon.</p>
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
        <h1>Page not found</h1>
        <p className="lead">The page you are looking for is not here.</p>
        <p>
          <a className="btn btn-primary" href="/">
            Go to the home page
          </a>
        </p>
      </div>
    </section>
  )
}

export function Privacy() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Privacy notice</h1>
        </div>
      </section>
      <section className="section">
        <div className="wrap narrow prose">
          <h2>What we collect</h2>
          <p>
            When you use the enquiry or appointment form we collect the details you type: your name, e-mail, phone number, institute,
            whether you are faculty/staff or a student, any date or message you add. We also keep a short, one-way coded fingerprint of
            your network address (never the address itself) so that we can stop automated abuse.
          </p>
          <h2>Why</h2>
          <p>Only to reply to your request about Rajat Sir's workshops and programmes. We do not sell or share your details and we do not use them for advertising.</p>
          <h2>Who sees it</h2>
          <p>
            Rajat Sir's team. The form is protected by Cloudflare Turnstile and the site is hosted on Cloudflare; our e-mail provider
            (Resend) delivers the message to us. These providers process the data only to run the service.
          </p>
          <h2>How long</h2>
          <p>Enquiries are deleted automatically after 18 months.</p>
          <h2>Your rights</h2>
          <p>
            You may ask to see, correct, export or delete your details at any time, and withdraw consent, by messaging us on WhatsApp
            or replying to our e-mail. This notice follows the principles of India's Digital Personal Data Protection Act, 2023.
          </p>
          <h2>Cookies and tracking</h2>
          <p>This site sets no advertising or analytics cookies. The bot-check on the forms may set a technical cookie while it runs.</p>
        </div>
      </section>
    </>
  )
}

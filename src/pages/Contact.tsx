import { EnquiryForm } from '../components/EnquiryForm'
import { Img } from '../components/Img'
import { PAYMENT, PHONES, waLink } from '../content/site'

export function Contact({ phone }: { phone: 'brochure' | 'legacy' }) {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>Enroll Now</h1>
          <p className="crumbs">
            <a href="/">Home</a> / Enroll Now
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div>
            <p className="eyebrow">Contact us</p>
            <h2>Contact Us With Your Details &amp; Ready To Start</h2>
            <p>
              WhatsApp:{' '}
              <a href={waLink(phone)} rel="noopener">
                {PHONES[phone].display}
              </a>
            </p>
            <p>
              Prefer a call back for your campus?{' '}
              <a href="/appointment">Book an appointment</a>.
            </p>
            <Img name="contact-art" alt="" sizes="(min-width: 900px) 420px, 92vw" />
          </div>
          <div className="form-card">
            <EnquiryForm kind="contact" id="enquiry" />
          </div>
        </div>
      </section>

      <section className="section tint">
        <div className="wrap payment">
          <p className="lead">{PAYMENT.indianIntro}</p>
          <h2>Payment Information</h2>
          <div className="grid2">
            <article className="panel">
              <p>{PAYMENT.indian}</p>
              <p>
                <strong>Through UPI</strong>
                <br />
                UPI ID / Bhim / Bharat Pe / Google Pay : <code>{PAYMENT.upi}</code>
              </p>
              <p>
                PayTM : <code>{PAYMENT.paytm}</code>
              </p>
              <p>
                <strong>QR Code</strong>
              </p>
              <Img name="qr" alt="UPI QR code" sizes="220px" className="qr" />
            </article>
            <article className="panel">
              <p>{PAYMENT.international}</p>
              <p>
                <strong>Pay through Paypal</strong>{' '}
                <a className="btn btn-outline" href={PAYMENT.paypal} rel="noopener noreferrer">
                  Pay Now
                </a>
              </p>
              <p>
                <strong>Through SWIFT</strong>
              </p>
              <dl className="swift">
                {PAYMENT.swift.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </article>
          </div>
        </div>
      </section>
    </>
  )
}

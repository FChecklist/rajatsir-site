import { BookingForm } from '../components/BookingForm'
import { Colleges } from '../components/Colleges'
import { Founders } from '../components/Founders'
import { Img } from '../components/Img'
import { Island } from '../components/Island'
import { CONTACT, ITS, MAX_STARTUPS, PRICE_INR, money } from '../content/site'

const FAQ = [
  ['Do I need an MVP, an app or a team first?', 'No. To raise funds you do not need an MVP, a working product, a PPT, an Excel sheet, a website, an app, a team or even money. You need to be clear on the 4 questions.'],
  ['How is payment made?', 'By UPI, card or net banking, through Razorpay. The payment is made to IT Services by Rajat Agarwal. No GST is charged. You get a confirmation e-mail with your private access link straight away, and Razorpay also sends its own receipt.'],
  ['What if money was taken but I got no confirmation?', `Write to ${CONTACT.email} with your payment ID, or call ${CONTACT.phoneDisplay}. A wrong or double charge is always put right.`],
  ['How many startups can join?', `Only 10 seats are available each month, so batches stay small. You can book up to ${MAX_STARTUPS} seats for your startups in one payment.`],
  ['What does "win" mean, exactly?', 'Before you start, you set three targets: how much outside money you will raise, your monthly sales, and your profit margin. Raise a quarter of your funding target by Step 9 and half your payment comes back. Reach half of each of the three by Step 12 and all of it does. Other people prove every number: funders, an accountant and your customers.'],
  ['Can you guarantee I will raise funds?', 'No, and nobody honest can. The money is a funder\'s decision. What we promise is simple: if you do the work and hit the targets, you get your payment back. If you do not, you keep what you learned.'],
  ['Is my data private?', 'Yes. Everything you enter in the programme tool is locked on your own device with a key made from your passphrase. We store only the locked copy and cannot read it. See the Privacy Notice.'],
  ['Where does the work happen?', 'On your own phone or laptop. Our servers only store the locked copy and pass messages, so the product costs you nothing extra and keeps working at your pace.'],
] as const

export function Home() {
  return (
    <>
      <section className="hero" id="top">
        <div className="wrap hero-in">
          <div className="hero-text">
            <p className="eyebrow">Rajat Agarwal, known as Rajat Sir</p>
            <h1>
              Startup success, <span>taught practically</span>
            </h1>
            <p className="lead">Startup coaching for founders, and the Student Success Workshop for colleges. No gyan, just results.</p>
            <p className="punch">
              {money(PRICE_INR)} to start.
              <br />₹0 if you win.
            </p>
            <p className="cta">
              <a className="btn btn-primary" href="#book">
                Book your seat
              </a>
              <a className="btn btn-ghost" href="#colleges">
                Workshop for colleges
              </a>
            </p>
          </div>
          <div className="hero-photo">
            <Img name="rajat" alt="Rajat Agarwal, Startup Coach" priority sizes="(max-width: 760px) 80vw, 440px" />
            <div className="namecard">
              <b>Rajat Agarwal</b>
              <span>Startup Coach</span>
            </div>
          </div>
        </div>
      </section>

      <Founders />

      <section className="section" id="book">
        <div className="wrap">
          <p className="eyebrow">Book your seat</p>
          <h2>
            {money(PRICE_INR)} per startup. Only 10 seats a month.
          </h2>
          <div className="split top book">
            <div className="card block teal price">
              <p className="amt">
                <span>₹</span>
                {PRICE_INR.toLocaleString('en-IN')}
              </p>
              <p className="per">per startup, GST not charged</p>
              <ul className="incl">
                <li>12 practical steps, from your money cycle to closing the deal</li>
                <li>Guidance for your own business, because every startup is different</li>
                <li>Small batches: only 10 seats a month</li>
                <li>A private access link by e-mail the moment your payment is confirmed</li>
                <li>Works on your own phone or laptop. Your answers are locked so only you can read them</li>
                <li>₹9,999 back at Step 9 and all {money(PRICE_INR)} back at Step 12, when you hit your targets</li>
              </ul>
              <p className="small">Pay securely by UPI, card or net banking through Razorpay. Your payment is made to IT Services by Rajat Agarwal.</p>
            </div>
            <div className="card block">
              <Island name="booking">
                <BookingForm />
              </Island>
            </div>
          </div>
        </div>
      </section>

      <Colleges />

      <section className="section tint" id="about">
        <div className="wrap split">
          <div className="about-photo">
            <Img name="rajat-photo" alt="Rajat Sir" sizes="(min-width: 900px) 460px, 92vw" />
          </div>
          <div>
            <p className="eyebrow">About your coach</p>
            <h2>Rajat Rajkamal Agarwal</h2>
            <p className="lead">The Expert in Raising Funds Without Investor &amp; Revenue Generation Frameworks that work in real life.</p>
            <p>
              Widely known as Rajat Sir, with his signature silver hair and razor-sharp insight, he's the go-to mentor for student entrepreneurs who want real results—not just motivation. He doesn't give 'Gyan' - He delivers 'Result'.
            </p>
            <p>
              With 25+ years of hardcore leadership at top brands like Airtel, Tata, and Ola, Rajat Sir has built, scaled, and led revenue-driven teams across India and the world. In 2017, in Bangalore, he met hundreds of startups while working with OLA as Business Head. What he saw changed how he thinks about fundraising: founders who knew the 4 questions made money for others, and investors followed. That is what he teaches, step by step.
            </p>
            <p>
              An MBA from IMT Ghaziabad (2002, scholarship holder) and advisor, consultant to 50+ global companies, Rajat Sir also spends his time where it matters most—teaching, training and mentoring college student founders who are ready to build real businesses, from the ground up.
            </p>
            <p>
              Rajat also runs <b>IT Services by Rajat Agarwal</b>, a software and IT services business. Payments for this programme are made to it through Razorpay.
            </p>
            <p className="cta">
              <a className="btn btn-primary" href="#book">
                Book your seat
              </a>
              <a className="btn btn-ghost" href={CONTACT.whatsappHref} target="_blank" rel="noopener">
                WhatsApp {CONTACT.phoneDisplay}
              </a>
            </p>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap narrow">
          <p className="eyebrow">Questions</p>
          <h2>Before you book</h2>
          {FAQ.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
          <p className="small">
            Policies: <a href={`${ITS}/policies/startup-coach/`} rel="noopener">Refund policy</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a>
          </p>
        </div>
      </section>
    </>
  )
}

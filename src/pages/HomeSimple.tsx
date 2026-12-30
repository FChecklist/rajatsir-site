import { Img } from '../components/Img'
import { Island } from '../components/Island'
import { CopyAddress } from '../components/CopyAddress'
import { ShareButton } from '../components/ShareButton'
import { COLLEGE } from '../content/site'

/**
 * The one-page site (v1.6.0 redesign): two offers, side by side.
 *   1. College Online (Seminar): the live online seminar series "Raise Funds Successfully", for colleges. Colleges write to with@rajatsir.com.
 *   2. Startup Founder's (Consultation): the 30-minute call, booked with the form below.
 * Owner orders 20 Dec 2026: the West Bengal, Odisha, Assam and Bangladesh wording is gone everywhere; no "Book your 1st discussion" button;
 * the Bangladesh mobile and time handling is gone from the booking form. The series follows the owner's own deck (the 4 questions).
 * Wording rules (BOSS rulings 2 Dec 2026): the rupee sign and never "Rs"; no we/our/us; one spelling "focused". No numbers or claims that are not the owner's.
 */
const SEMINARS = [
  {
    n: 1,
    tag: 'Foundation',
    title: 'What Makes a Startup Succeed',
    line: 'How an investor defines a startup: repeatable, scalable and profitable. Why profit gives a company its real value.',
  },
  {
    n: 2,
    tag: 'Evaluate',
    title: 'How Much to Raise, and Why',
    line: 'Know your money cycle, work out what your business needs, and ask for a precise amount with a clear reason.',
  },
  {
    n: 3,
    tag: 'Identify',
    title: 'Who Can Really Invest',
    line: 'The right type of investor for your startup, and how to profile and identify the one who can really invest.',
  },
  {
    n: 4,
    tag: 'Approach',
    title: 'How to Reach Investors, So They Listen to You',
    line: 'How to approach the right investor, your first 2 minutes, and your first meeting.',
  },
  {
    n: 5,
    tag: 'Deal',
    title: 'Why Investors Say Yes, and How to Close the Deal',
    line: 'Why they will invest, how to make the “Godfather” offer, and how to close the deal.',
  },
] as const

export function HomeSimple() {
  return (
    <>
      <section className="hero" id="top">
        <div className="wrap hero-in">
          <div className="hero-text">
            <p className="eyebrow">Rajat Agarwal, known as Rajat Sir</p>
            <h1>
              Founders know what they want. <span>Still they are not able to. WHY?</span>
            </h1>
            <p className="lead">Rajat Sir is a Startup Coach, mentor and teacher, for startup founders and college students.</p>
            <div className="offers">
              <a className="card offer-card college" href="#college">
                <span className="offer-kicker">For colleges</span>
                <span className="offer-title">College Online (Seminar)</span>
                <span className="offer-line">Raise Funds Successfully: a live online seminar series for your students.</span>
                <span className="offer-go">See the seminars →</span>
              </a>
              <a className="card offer-card founder" href="#founder">
                <span className="offer-kicker">For founders</span>
                <span className="offer-title">Startup Founder&apos;s (Consultation)</span>
                <span className="offer-line">A 30-minute call on your project, your deck and where you are stuck.</span>
                <span className="offer-go">Book a call →</span>
              </a>
            </div>
          </div>
          <div className="hero-photo">
            {/* The owner's photograph exactly as supplied: no crop, no filter, no overlay, no distortion. Its own width and height are kept. */}
            <Img name="rajat" alt="Rajat Agarwal, known as Rajat Sir, Startup Coach" priority sizes="(max-width: 760px) 80vw, 440px" />
            <p className="photo-caption">
              <b>Rajat Agarwal</b>
              <span>Startup Coach</span>
            </p>
          </div>
        </div>
      </section>

      <section className="section" id="about">
        <div className="wrap narrow">
          <p className="story">Just as a torch does not create the way, but only shows it to you in the dark, Rajat Sir is your guide.</p>
        </div>
      </section>

      <section className="section tint" id="college">
        <div className="wrap">
          <p className="eyebrow">College Online (Seminar)</p>
          <h2>Raise Funds Successfully</h2>
          <p className="lead">The 4 questions every founder must answer to raise funds and make money. A live online series for your students.</p>
          <ol className="journey">
            {SEMINARS.map((s) => (
              <li className="card seminar" key={s.n}>
                <span className="seminar-n" aria-hidden="true">
                  {s.n}
                </span>
                <span className="seminar-tag">{s.tag}</span>
                <h3>{`Seminar ${s.n}: ${s.title}`}</h3>
                <p>{s.line}</p>
              </li>
            ))}
          </ol>
          <p>Each seminar can be booked on its own, or as the full series. Rajat Sir takes it live online for your college.</p>
          <div className="card block teal college-contact" id="invite">
            <h3>Invite Rajat Sir to your college</h3>
            <p>Write to <a href={COLLEGE.mailtoHref}>{COLLEGE.email}</a>. Please say your college, city, who will attend, and which seminar you want.</p>
            <div className="cta">
              <a className="btn btn-primary big" href={COLLEGE.mailtoHref}>
                E-mail the college seminar enquiry
              </a>
              <a className="btn on-teal big" href="/seminar.pdf" download>
                Seminar page (PDF)
              </a>
              <Island name="share">
                <ShareButton />
              </Island>
              <Island name="copy">
                <CopyAddress />
              </Island>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="founder">
        <div className="wrap narrow">
          <p className="eyebrow">Startup Founder&apos;s (Consultation)</p>
          <h2>You know everything. Everyone gives advice. Still you are struggling.</h2>
          <div className="choices">
            <div className="card block">
              <h3>Choice 1</h3>
              <p>Be a sceptic and do not talk to Rajat Sir.</p>
            </div>
            <div className="card block teal">
              <h3>Choice 2</h3>
              <p>Have faith and talk to Rajat Sir.</p>
            </div>
          </div>
          <h3>What happens in the 30 minutes</h3>
          <ol className="steps3">
            <li>
              <b>Your project.</b> Rajat Sir reviews it with you.
            </li>
            <li>
              <b>Your deck.</b> He reviews it with you.
            </li>
            <li>
              <b>Where you are stuck.</b> You say it, and you look at it together.
            </li>
          </ol>
        </div>
      </section>

      <section className="section tint" id="book">
        <div className="wrap narrow">
          <p className="eyebrow">Startup Founder&apos;s (Consultation)</p>
          <h2>Book your call</h2>
          <ol className="steps3">
            <li>Pick one of the next open days.</li>
            <li>Verify your e-mail with the code sent to you.</li>
            <li>Write your name and mobile number.</li>
            <li>Press the book button. Rajat Sir calls you on your mobile number at the time shown.</li>
          </ol>
          <Island name="call">
            <p className="small">Loading the calendar…</p>
          </Island>
          <noscript>
            <p className="banner">
              The calendar needs JavaScript. Please turn JavaScript on in your browser to book.
            </p>
          </noscript>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap narrow">
          <p className="eyebrow">Quick answers</p>
          <h2>Before you book</h2>
          <dl className="qa">
            <dt>How do colleges book a seminar?</dt>
            <dd>Write to {COLLEGE.email}. Say your college, city, who will attend and which seminar you want. Rajat Sir replies and agrees a date with you.</dd>
            <dt>What do founders get?</dt>
            <dd>A 30-minute call with Rajat Sir to review your project, your deck, and where you are stuck.</dd>
            <dt>When is the founder call?</dt>
            <dd>At 11:00 to 11:30 AM India time (IST), on the day you pick. Rajat Sir calls you on the mobile number you give.</dd>
          </dl>
        </div>
      </section>

      <section className="section tint" id="contact">
        <div className="wrap narrow">
          <p className="eyebrow">Contact</p>
          <h2>Get in touch</h2>
          <p>Colleges: write to <a href={COLLEGE.mailtoHref}>{COLLEGE.email}</a>. Founders: to book, use the booking form above.</p>
        </div>
      </section>
    </>
  )
}

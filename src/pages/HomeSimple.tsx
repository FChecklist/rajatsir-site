import { Img } from '../components/Img'
import { Island } from '../components/Island'
import { CONTACT, FIRST_DISCUSSION_INR, MARKETS, money } from '../content/site'

/**
 * The one-page site (v1.2.0 redesign, from the founder's and the student's side). The owner's own story lines stay, with polished grammar only.
 * The earlier long home page is kept untouched in Home.tsx and is shown again by setting LEGACY_HOME = true in content/site.ts.
 * Old anchors keep working: #founders #colleges #deal #faq #contact #book #about #programme are all real sections below.
 * Nothing here is invented: the price, the three review points and "Fees: as per project" are the owner's order of 1 Dec 2026.
 * No payment is taken on this page, so the page never says how or when the fee is paid (v1.4.0: it only says that Rajat Sir's office confirms the booking by e-mail).
 * v1.4.0 wording rules (BOSS rulings 2 Dec 2026): the rupee sign and never "Rs"; no we/our/us; one spelling "focused".
 */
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
            <p className="lead">This programme is for startup founders and college students of {MARKETS.line}.</p>
            <div className="card block offer">
              <h2>Your 1st discussion</h2>
              <p className="offer-for">Review your project, deck, and where you are stuck.</p>
              <p className="offer-price">{`1st 30 minutes call - ${money(FIRST_DISCUSSION_INR)}`}</p>
              <p className="offer-fees">Fees: as per project.</p>
              <p className="cta">
                <a className="btn btn-primary big" href="#book">
                  Book your 1st discussion
                </a>
              </p>
              <p className="small">Book your discussion. No payment is taken on this page.</p>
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

      <section className="section tint" id="programme">
        <div className="wrap narrow">
          <p className="eyebrow">The programme</p>
          <h2>“Focussed work on Start-up Success” is the programme designed exactly for you.</h2>
          <p className="story">You know everything. Everyone gives advice. Still you are struggling.</p>
          <h3>Two simple choices</h3>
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
          <p className="cta">
            <a className="btn btn-primary big" href="#book">
              Book your 1st discussion
            </a>
          </p>
        </div>
      </section>

      <section className="section" id="for-you">
        <div className="wrap narrow">
          <p className="eyebrow">Is this for you?</p>
          <h2>Find yourself below</h2>
          <div className="routes">
            <div className="card block" id="founders">
              <h3>If you are a founder</h3>
              <p>You know what you want. Everyone gives you advice. Still you are not able to get there.</p>
              <p>Bring your project and your deck to the 1st discussion. Say plainly where you are stuck.</p>
            </div>
            <div className="card block" id="colleges">
              <h3>If you are a student</h3>
              <p>You have a project or an idea, and you want to move it forward, but you are stuck somewhere.</p>
              <p>Bring it to the 1st discussion. Say plainly where you are stuck.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="markets">
        <div className="wrap narrow">
          <p className="eyebrow">Who the programme is for</p>
          <h2>Founders and students of West Bengal, Odisha, Assam and Bangladesh</h2>
          <p>The programme is focused on startup founders and college students of West Bengal, Odisha, Assam and Bangladesh. If that is you, you are most welcome. The booking form takes Indian and Bangladesh mobile numbers. From Bangladesh, you may begin your number with +880 or with 01. If your number is from another country, please write on WhatsApp or by e-mail. Rajat Sir&apos;s office will gladly help you arrange your 1st discussion.</p>
        </div>
      </section>

      <section className="section tint" id="thirty">
        <div className="wrap narrow">
          <p className="eyebrow">The 1st discussion</p>
          <h2>What happens in the 30 minutes</h2>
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

      <section className="section" id="deal">
        <div className="wrap narrow">
          <p className="eyebrow">Fees</p>
          <h2>What it costs</h2>
          <div className="card block fees">
            <p className="offer-price">{`1st 30 minutes call - ${money(FIRST_DISCUSSION_INR)}`}</p>
            <p className="offer-fees">Fees: as per project.</p>
            <p className="small">No payment is taken on this page.</p>
          </div>
        </div>
      </section>

      <section className="section tint" id="book">
        <div className="wrap narrow">
          <p className="eyebrow">Book</p>
          <h2>Book your 1st discussion</h2>
          <ol className="steps3">
            <li>Pick a day in the calendar below.</li>
            <li>Write your name, mobile number and e-mail.</li>
            <li>Press the book button. Rajat Sir calls you on your mobile number at the time shown.</li>
          </ol>
          <p className="lead">
            Book your discussion. <b>No payment is taken on this page.</b> Rajat Sir&apos;s office confirms your booking by e-mail.
          </p>
          <Island name="call">
            <p className="small">Loading the calendar…</p>
          </Island>
          <noscript>
            <p className="banner">
              The calendar needs JavaScript. Please message Rajat Sir&apos;s office on <a href={CONTACT.whatsappHref}>WhatsApp</a> or write to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
            </p>
          </noscript>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="wrap narrow">
          <p className="eyebrow">Quick answers</p>
          <h2>Before you book</h2>
          <dl className="qa">
            <dt>What do I get?</dt>
            <dd>A 30-minute call with Rajat Sir to review your project, your deck, and where you are stuck.</dd>
            <dt>What does it cost?</dt>
            <dd>{`The 1st 30 minutes call is ${money(FIRST_DISCUSSION_INR)}. Fees: as per project.`}</dd>
            <dt>Do I pay on this page?</dt>
            <dd>No. No payment is taken on this page.</dd>
            <dt>When is the call?</dt>
            <dd>At 11:00 to 11:30 AM India time (IST), on the day you pick. Rajat Sir calls you on the mobile number you give.</dd>
            <dt>I am in Bangladesh. What time is that for me?</dt>
            <dd>Bangladesh time is 30 minutes ahead of India time. The call at 11:00 AM IST is at 11:30 AM in Bangladesh. The booking form takes Indian and Bangladesh mobile numbers. From Bangladesh, you may begin your number with +880 or with 01. If your number is from another country, please write on WhatsApp or by e-mail. Rajat Sir&apos;s office will gladly help you arrange your 1st discussion.</dd>
          </dl>
        </div>
      </section>

      <section className="section tint" id="contact">
        <div className="wrap narrow">
          <p className="eyebrow">Contact</p>
          <h2>Write to Rajat Sir</h2>
          <p>
            E-mail: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            <br />
            WhatsApp: <a href={CONTACT.whatsappHref} target="_blank" rel="noopener">{CONTACT.phoneDisplay}</a>
          </p>
        </div>
      </section>
    </>
  )
}

import { Img } from '../components/Img'
import { Island } from '../components/Island'
import { CONTACT } from '../content/site'

/**
 * The one-page site (v1.1.0). The owner's own story, in his order, with spelling and grammar polished only.
 * The earlier long home page is kept untouched in Home.tsx and is shown again by setting LEGACY_HOME = true in content/site.ts.
 * The empty anchors keep every old link (/#founders, /#colleges, /#deal, /#faq) landing on this page.
 */
export function HomeSimple() {
  return (
    <>
      <span id="founders" />
      <span id="colleges" />
      <span id="deal" />
      <span id="faq" />
      <span id="contact" />
      <section className="hero" id="top">
        <div className="wrap hero-in">
          <div className="hero-text">
            <p className="eyebrow">Rajat Agarwal, known as Rajat Sir</p>
            <h1>
              Founders know what they want. <span>Still they are not able to. WHY?</span>
            </h1>
            <p className="cta">
              <a className="btn btn-primary big" href="#book">
                Book your 30-minute call
              </a>
            </p>
            <p className="small">Free call. The current wait list is 4 weeks.</p>
          </div>
          <div className="hero-photo">
            {/* The owner's photograph exactly as supplied: no crop, no edit. Its own width and height are kept. */}
            <Img name="rajat" alt="Rajat Agarwal, known as Rajat Sir, Startup Coach" priority sizes="(max-width: 760px) 80vw, 440px" />
            <div className="namecard">
              <b>Rajat Agarwal</b>
              <span>Startup Coach</span>
            </div>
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
          <h2>“Raise funds successfully” is the programme designed exactly for you.</h2>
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
              Book your 30-minute call
            </a>
          </p>
        </div>
      </section>

      <section className="section" id="book">
        <div className="wrap narrow">
          <p className="eyebrow">Book</p>
          <h2>Book your 30-minute call</h2>
          <p className="lead">Current wait list is 4 weeks. Pick a day below.</p>
          <Island name="call">
            <p className="small">Loading the calendar…</p>
          </Island>
          <noscript>
            <p className="banner">
              The calendar needs JavaScript. Please message us on <a href={CONTACT.whatsappHref}>WhatsApp</a> or write to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
            </p>
          </noscript>
        </div>
      </section>
    </>
  )
}

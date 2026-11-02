import { Img } from './Img'
import { Island } from './Island'
import { EnquiryTabs } from './EnquiryTabs'

export function Colleges() {
  return (
    <>
      <section className="section" id="colleges">
        <div className="wrap">
          <p className="eyebrow">For colleges: Student Success Workshop by Rajat Sir</p>
          <h2>How to Successfully Generate Funds and Get the Best Job</h2>
          <ul className="points">
            <li>
              <Img name="ic-funding" alt="" sizes="48px" />
              <span>Getting Funding</span>
            </li>
            <li>
              <Img name="ic-revenue" alt="" sizes="48px" />
              <span>Generating Revenue</span>
            </li>
            <li>
              <Img name="ic-job" alt="" sizes="48px" />
              <span>Getting a Job</span>
            </li>
          </ul>
          <div className="split">
            <div className="about-visual">
              <Img name="about-bottom" alt="" sizes="(min-width: 900px) 320px, 70vw" />
              <div className="badge">
                <strong>150 +</strong>
                <span>Seminars</span>
              </div>
            </div>
            <div>
              <div className="cards two">
                <div className="card">
                  <Img name="fw-revenue" alt="" sizes="60px" />
                  <h3>How to Generate ₹1 Crore in Revenue: Without Risk</h3>
                </div>
                <div className="card">
                  <Img name="fw-invest" alt="" sizes="60px" />
                  <h3>How to Raise ₹1 Crore in Funding: Without Investors</h3>
                </div>
              </div>
              <p>
                <a className="btn btn-primary" href="#contact">
                  Enquire Now
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section tint">
        <div className="wrap">
          <p className="eyebrow">Learn from the master</p>
          <h2>4-Hour in-campus Workshop</h2>
          <div className="workshop">
            <Img name="collage-1" alt="Students discussing at a laptop" sizes="(min-width: 900px) 380px, 92vw" />
            <div>
              <p className="lead">4-Hour in-campus practical Workshop for all your Students on</p>
              <div className="cards two">
                <div className="card">
                  <Img name="ic-funding" alt="" sizes="48px" />
                  <h3>Raise ₹1 Crore in Funding</h3>
                </div>
                <div className="card">
                  <Img name="ic-revenue" alt="" sizes="48px" />
                  <h3>Generate ₹1 Crore in Revenue</h3>
                </div>
              </div>
            </div>
          </div>
          <div className="grid3">
            <article className="panel">
              <Img name="collage-2" alt="Students in a workshop" sizes="(min-width: 900px) 360px, 92vw" />
              <h3>Workshop Format &amp; Structure</h3>
              <p>
                <strong>4 Hours - On Campus Program</strong>
              </p>
              <p>Covers:</p>
              <ul>
                <li>How to Raise ₹1 Crore in Investment: Without Funding</li>
                <li>How to Generate ₹1 Crore in Revenue: Without Risk</li>
              </ul>
            </article>
            <article className="panel">
              <Img name="collage-3" alt="Students learning together" sizes="(min-width: 900px) 360px, 92vw" />
              <h3>Weekly Online Follow-Up Sessions &amp; Handholding</h3>
              <ul>
                <li>Program 1: How to Raise ₹1 Crore in Investment: Without Funding</li>
                <li>Program 2: How to Generate ₹1 Crore in Revenue: Without Risk</li>
              </ul>
            </article>
            <article className="panel">
              <Img name="collage-4" alt="A mentor guiding a student" sizes="(min-width: 900px) 360px, 92vw" />
              <h3>1:1 Mentorship</h3>
              <ul>
                <li>Individual Mentorship to Raise ₹1 Crore: Without Funding</li>
                <li>Individual Mentorship to Generate ₹1 Crore in Revenue: Without Risk</li>
              </ul>
            </article>
          </div>
          <div className="grid2">
            <article className="panel">
              <Img name="collage-5" alt="Students of every stream" sizes="(min-width: 900px) 540px, 92vw" />
              <h3>Who should Attend</h3>
              <ul>
                <li>All Students should attend (any stream / tech / non tech)</li>
                <li>Every Student who wants to become successful in life</li>
              </ul>
            </article>
            <article className="panel">
              <Img name="collage-6" alt="Students celebrating success" sizes="(min-width: 900px) 540px, 92vw" />
              <h3>What Students Will Walk Away With</h3>
              <ul>
                <li>Will be able to Raise ₹1 Crore in Funding: Without Investors</li>
                <li>Will be able to Generate ₹1 Crore in Revenue: Without Risk</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="contact">
        <div className="wrap split">
          <div>
            <p className="eyebrow">Get in touch</p>
            <h2>Elevate your College with Success Stories</h2>
            <p>Don't live with pain, elevate your college with success stories. To know how, send us your details. We reply by e-mail.</p>
            <h3 className="h3">Bring This Program to Your Campus</h3>
            <p>
              If your college is serious about creating successful startups, not just final-year projects, this is the single most powerful program your students want. Let your students discover how to build a revenue-first, investor-free startup—before graduation.
            </p>
            <p className="quote">With you always - Rajat Sir</p>
          </div>
          <div className="form-card">
            <Island name="enquiry">
              <EnquiryTabs />
            </Island>
          </div>
        </div>
      </section>
    </>
  )
}

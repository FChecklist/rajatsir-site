import { Img } from '../components/Img'
import { SERVICES } from '../content/site'

export function Investors() {
  return (
    <>
      <section className="hero alt">
        <div className="wrap">
          <p className="eyebrow">Hello Entrepreneur,</p>
          <h1>Mentorship makes difference.</h1>
          <p className="lead">
            Google Map helps you navigate better, Rajat Sir as a mentor, is the Google Map for Your Success.
          </p>
          <p>
            <a className="btn btn-primary" href="/contact#enquiry">
              Enquiry Now
            </a>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap slides">
          <article className="panel">
            <Img name="b-banner-1" alt="" sizes="(min-width: 900px) 360px, 92vw" />
            <p className="eyebrow">Startup Investment</p>
            <h2>Learn - What Investors Want ?</h2>
            <p>
              Learn to catch fish. Rajat Sir, helps you to understand what Investors Want. The world famous program, must for every
              entrepreneur. His Vision is to make the secret of investment know to everyone.
            </p>
            <a className="btn btn-primary" href="/contact">
              Book your Strategy Call
            </a>
          </article>
          <article className="panel">
            <Img name="b-banner-2" alt="" sizes="(min-width: 900px) 360px, 92vw" />
            <p className="eyebrow">Startup Success</p>
            <h2>Success needs Right Direction</h2>
            <p>Rajat Sir, is your mentor who knows what is right for your business to grow. His mission is to make you successful.</p>
            <a className="btn btn-primary" href="/contact">
              What Investors Want
            </a>
          </article>
          <article className="panel">
            <Img name="b-banner-3" alt="" sizes="(min-width: 900px) 360px, 92vw" />
            <p className="eyebrow">All about Rajat Sir</p>
            <h2>Learn to fish yourself</h2>
            <p>
              Rajat Sir, is an internationally renowned mentor, teacher and a consultant. He have guided hundreds of students, co-founders
              and start-up teams in their business. He has over 21 years’ experience in consulting and teaching. Like a “Guru” he is able
              to see through the strength and weaknesses in a project, start-up and is able to guide them. His world popular course “What
              Investors Want” is a must do for every person.
            </p>
            <p className="chips">
              <span>Understand</span>
              <span>Investors</span>
              <span>Strategy</span>
            </p>
          </article>
        </div>
      </section>

      <section className="section tint">
        <div className="wrap">
          <p className="eyebrow">Learn from the master</p>
          <h2>What Investors Want</h2>
          <p className="lead">“30 Days Coaching and Lifelong Mentorship”</p>
          <div className="grid3">
            {SERVICES.map((s) => (
              <article className="panel" key={s.title}>
                <Img name={s.img} alt="" sizes="(min-width: 900px) 360px, 92vw" />
                <h3>
                  <a href="/services">{s.title}</a>
                </h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <Img name="b-why" alt="" sizes="(min-width: 900px) 460px, 92vw" />
          <div>
            <p className="eyebrow">Reason to choose Rajat Sir</p>
            <p>Rajat Sir, coaches you to Fish. He shows the right way to get investment and get success in your business.</p>
            <p>
              Rajat Sir, is the Mentor, the Guru, whose mission is to coach entrepreneurs to get investment and set up business
              successfully.
            </p>
            <h3>Investors Requirements</h3>
            <p>
              Investors require you to speak Universal Investors Language. You don’t need fancy presentation. All you need is to speak in
              investors language to get investments.
            </p>
            <h3>Business Success Coaching</h3>
            <p>
              A Coach knows the strength and weakness of its players. Rajat Sir, helps you to build on your strengths and overcome your
              weaknesses. He makes you Investor ready.
            </p>
            <h3>Financials &amp; Investment</h3>
            <p>
              Financials and Investments are function of various combinations applied successfully. Is your business credit driver, is it
              producing right cash. All these are answered you when you understand Universal Investors Language.
            </p>
          </div>
        </div>
      </section>

      <section className="section contact-band">
        <div className="wrap split">
          <Img name="b-quote" alt="" sizes="(min-width: 900px) 460px, 92vw" />
          <div>
            <h2>Enroll Now</h2>
            <p>Join the “What Investors Want” 30+30+30 program now and become successful.</p>
            <a className="btn btn-primary" href="/contact">
              What Investors Want
            </a>
          </div>
        </div>
      </section>
    </>
  )
}

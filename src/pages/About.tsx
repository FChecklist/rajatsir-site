import { Img } from '../components/Img'
import { waLink } from '../content/site'

const LEARN = [
  { img: 'learn-idea', h: 'Revenue First, Always', t: 'Turn your idea into a cash machine—before pitching to anyone.' },
  { img: 'learn-investor', h: 'Fund Without Chasing Investors', t: 'Discover smart, zero-equity ways to raise capital (yes, even in college!).' },
  { img: 'learn-framework', h: 'Templates. Playbooks. Systems.', t: 'These aren\'t theories—they’re frameworks that deliver real results.' },
  { img: 'learn-strategy', h: 'Top-Level Strategy, Bottom-Level Hustle', t: 'Learn from someone who’s played the big game—and helps you win yours.' },
  { img: 'learn-students', h: 'For Students, Loved by Colleges', t: "Whether you're in engineering, commerce, arts, or science—if you're building something, this is for you." },
]

const TEAM = [
  { img: 'suman', name: 'Mr. Suman P.', role: 'Program Director', t: 'He runs the show effectively at the backend. He plans and runs various Start Up Programs.' },
  { img: 'subhadip', name: 'Mr Subhadip C.', role: 'Content Director', t: 'He designs the content for various Start Up Programs.' },
  { img: 'suvajit', name: 'Mr Suvajit G.', role: 'Campaign Director', t: 'He designs and run various digital campaigns.' },
]

export function About() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>About</h1>
          <p className="crumbs">
            <a href="/">Home</a> / About
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div>
            <h2>Rajat Rajkamal Agarwal</h2>
            <p className="lead">
              The Expert in Revenue Generation &amp; Raising Funds Without Investors Frameworks that works in real life.
            </p>
            <p>
              Widely known as Rajat Sir, with his signature silver hair and razor-sharp insight, he’s the go-to mentor for student
              entrepreneurs who want real results—not just motivation.
            </p>
            <p>He brings two powerful, field-tested frameworks to college startups:</p>
            <div className="cards two">
              <div className="card">
                <Img name="fw-revenue" alt="" sizes="60px" />
                <h3>Revenue Generation Framework</h3>
              </div>
              <div className="card">
                <Img name="fw-invest" alt="" sizes="60px" />
                <h3>Get Investment Without Investors Framework</h3>
              </div>
            </div>
          </div>
          <Img name="rajat-photo" alt="Rajat Sir" priority sizes="(min-width: 900px) 460px, 92vw" />
        </div>
      </section>

      <section className="section tint">
        <div className="wrap">
          <h2>Why Listen to Him?</h2>
          <p>
            With 25+ years of hardcore leadership at top brands like Airtel, Tata, and Ola, Rajat Sir has built, scaled, and led
            revenue-driven teams across India and the world. Now, he’s bringing the same energy to college campuses—equipping student-led
            startups with what actually works.
          </p>
          <p>
            An MBA from IMT Ghaziabad (2002, scholarship holder) and advisor, consultant to 50+ global companies, Rajat Sir also spends his
            time where it matters most—teaching, training and mentoring college student founders who are ready to build real businesses,
            from the ground up.
          </p>
          <h2>Why College Startups Swear By His Program</h2>
          <p>
            <strong>100% Practical &amp; Action-Oriented</strong>
          </p>
          <p>No fluff, no gyan, just stuff that works.</p>
          <p>You walk away with frameworks, tools, and repeatable systems.</p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>What You'll Learn:</h2>
          <div className="grid5">
            {LEARN.map((l) => (
              <article className="panel learn" key={l.h}>
                <Img name={l.img} alt="" sizes="70px" />
                <h3>{l.h}</h3>
                <p>{l.t}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section tint">
        <div className="wrap narrow">
          <h2>Bring This Program to Your Campus</h2>
          <p>
            If your college is serious about creating successful startup, not just final-year projects, this is the single most powerful
            program your students wants.
          </p>
          <p>Let your students discover how to build a revenue-first, investor-free startup—before graduation.</p>
          <p>This program will benefit all your students, immensely.</p>
          <p className="quote">With you always - Rajat Sir</p>
          <p>
            WhatsApp:{' '}
            <a href={waLink('brochure')} rel="noopener">
              +91 85277 36611
            </a>
          </p>
          <p>
            <a className="btn btn-primary" href="/appointment">
              Book an appointment
            </a>
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <Img name="pallavi" alt="Dr Pallavi Agarwal" sizes="(min-width: 900px) 360px, 70vw" />
          <div>
            <h2>All about Pallavi Agarwal</h2>
            <p>
              Dr Pallavi Agarwal, is PhD in Statistics, she specializes in data driven business modelling. She also loves to teach and
              guide Start Ups. With over 18 years of experience in designing statistical models for business excellence, she is a renowned
              consultant and a teacher.
            </p>
          </div>
        </div>
      </section>

      <section className="section tint">
        <div className="wrap">
          <h2>Meet the team</h2>
          <div className="grid3">
            {TEAM.map((m) => (
              <article className="panel team" key={m.name}>
                <Img name={m.img} alt={m.name} sizes="(min-width: 900px) 320px, 80vw" />
                <h3>{m.name}</h3>
                <p className="role">{m.role}</p>
                <p>{m.t}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

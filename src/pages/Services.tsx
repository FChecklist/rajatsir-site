import { Img } from '../components/Img'
import { SERVICES } from '../content/site'

export function Services() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <h1>What Investors Want</h1>
          <p className="lead">30+30+30 day mentorship program</p>
          <p className="crumbs">
            <a href="/">Home</a> / What Investors Want
          </p>
        </div>
      </section>
      <section className="section">
        <div className="wrap grid3">
          {SERVICES.map((s) => (
            <article className="panel" key={s.title}>
              <Img name={s.img} alt="" sizes="(min-width: 900px) 360px, 92vw" />
              <h2 className="h3">{s.title}</h2>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
        <div className="wrap center">
          <a className="btn btn-primary" href="/contact">
            Enroll Now
          </a>
        </div>
      </section>
    </>
  )
}

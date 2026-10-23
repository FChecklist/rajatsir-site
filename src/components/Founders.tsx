import { PRICE_INR, money } from '../content/site'

const Q4 = [
  ['1', 'How much', 'How much to ask, and why.'],
  ['2', 'Identify', 'How to identify the right investor.'],
  ['3', 'Approach', 'How to approach the right investor.'],
  ['4', 'Deal', "How to make a 'Godfather' offer."],
] as const

const STEPS = [
  { cls: 'g1', title: 'How much', start: 1, items: ['The idea on trial', 'Customer truth', 'The real work and the real cost', 'The ask'] },
  { cls: 'g2', title: 'Identify', start: 5, items: ['Find the right money', 'Get a warm door'] },
  { cls: 'g3', title: 'Approach', start: 7, items: ['Reach out', 'Pitch to outsiders'] },
  { cls: 'g4', title: 'Deal', start: 9, items: ['Get the first money', 'Prove your sales', 'Prove your profit', 'The rest of the money, and the claim'] },
] as const

export function Founders() {
  return (
    <>
      <section className="stats" aria-label="Why now">
        <div className="wrap stats-in">
          <div className="stat">
            <b>₹1 lakh crore</b>
            <span>raised by Indian startups in 2025 (about $11 billion)</span>
          </div>
          <div className="stat">
            <b>~8x</b>
            <span>growth of India's economy from 2000 to 2025 ($0.46T to $3.92T, estimate)</span>
          </div>
          <div className="stat">
            <b>&lt; 6 months</b>
            <span>to raise funds when the 4 questions are clear</span>
          </div>
        </div>
      </section>

      <section className="section" id="founders">
        <div className="wrap">
          <p className="eyebrow">For founders: startup coaching</p>
          <h2>Money is available. The question is who gets it.</h2>
          <p className="lead">You are the luckiest generation.</p>
          <div className="split top">
            <div>
              <div className="card block">
                <h3>A job meets needs. It does not fund dreams.</h3>
                <p>Housing, food and bills get paid. The own house, the car, the children's education and real wealth stay unfinished unless you take steps for your dreams.</p>
              </div>
              <div className="card block teal">
                <h3>Two types of people</h3>
                <p>
                  <b>1.</b> Those who make money.
                  <br />
                  <b>2.</b> Those who make money <em>for others</em>.
                </p>
                <p className="note">Investors back the second kind. Your ultimate objective is to make money for others.</p>
              </div>
            </div>
            <div className="card block">
              <h3>Who is funding startups today</h3>
              <ul className="srcs">
                {['Venture funds', 'Angel funds', 'HNI investors', 'Government grants', 'Company programmes', 'University and college grants', 'Industry associations'].map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <p className="note">Over ₹1 lakh crore of funding is available in India today.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section tint" id="questions">
        <div className="wrap">
          <p className="eyebrow">The shocking discovery</p>
          <h2>To raise funds you do not need an MVP, a product, a PPT, a website, an app or a team.</h2>
          <p className="lead">You need to be clear on these 4 questions.</p>
          <ol className="q4">
            {Q4.map(([n, h, t]) => (
              <li key={n}>
                <span className="n">{n}</span>
                <h3>{h}</h3>
                <p>{t}</p>
              </li>
            ))}
          </ol>
          <div className="card block def">
            <h3>What an investor calls a startup</h3>
            <p>A search for a business model that is</p>
            <p className="chain">
              <span>Repeatable</span> <i aria-hidden="true">→</i> <span>Scalable</span> <i aria-hidden="true">→</i> <span>Profitable</span>
            </p>
          </div>
        </div>
      </section>

      <section className="section" id="taste">
        <div className="wrap">
          <p className="eyebrow">A taste of Question 1: how much to ask</p>
          <h2>Can you run a ₹30 lakh business with ₹7,000?</h2>
          <div className="split top">
            <div className="card block">
              <h3>The vegetable seller's math</h3>
              <dl className="math">
                <div>
                  <dt>Buys</dt>
                  <dd>₹7,000 per day</dd>
                </div>
                <div>
                  <dt>Sells</dt>
                  <dd>₹8,000 per day</dd>
                </div>
                <div>
                  <dt>Runs</dt>
                  <dd>365 days a year</dd>
                </div>
              </dl>
              <div className="res">
                <div>
                  <b>~₹30 lakh</b>
                  <span>turnover in 1 year</span>
                </div>
                <div className="good">
                  <b>₹3.5 lakh</b>
                  <span>profit in 1 year</span>
                </div>
              </div>
              <p className="note">From Reliance to the vegetable seller, every business survives only if it understands its money cycle.</p>
            </div>
            <div className="card block">
              <h3>How the money cycle decides turnover</h3>
              <p className="small">On a base of just ₹1 lakh.</p>
              <div className="tw">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th scope="col">Money cycle</th>
                      <th scope="col">Times in 1 year</th>
                      <th scope="col">Turnover</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">1 day</th><td>365</td><td><b>₹3.65 crore</b></td></tr>
                    <tr><th scope="row">1 week (7 days)</th><td>52</td><td><b>₹52 lakh</b></td></tr>
                    <tr><th scope="row">1 month (30 days)</th><td>12</td><td><b>₹12 lakh</b></td></tr>
                  </tbody>
                </table>
              </div>
              <p className="note">The shorter the cycle, the more business from the same money. ₹2.5 lakh on a 1-week cycle reaches about the revenue ₹10 lakh reaches on a monthly one.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section tint" id="deal">
        <div className="wrap">
          <p className="eyebrow">The deal</p>
          <h2>{money(PRICE_INR)} to start. ₹0 if you win.</h2>
          <p className="lead">You pay {money(PRICE_INR)} per startup. You earn it back as you hit targets that you set yourself and that other people prove.</p>
          <div className="split top">
            <div className="card block">
              <h3>Half back at Step 9</h3>
              <p>
                Before you start, you set your funding target. When a quarter of it is in your bank account, confirmed by the person who funded you, <b>₹9,999 comes back</b>.
              </p>
            </div>
            <div className="card block teal">
              <h3>All back at Step 12</h3>
              <p>
                Reach all three, each proven by other people: <b>sales</b> of at least half your sales target for 30 days, <b>money raised</b> of at least half your funding target, and a <b>profit margin</b> of at least half the margin you stated. <b>The rest comes back, all {money(PRICE_INR)}.</b>
              </p>
            </div>
          </div>
          <div className="card block">
            <h3>The honest fine print</h3>
            <ul className="fine">
              <li>We do not promise that anyone will raise money. Nobody honest can. We pay back founders who do the work and get the result.</li>
              <li>You set your three targets in Steps 1 and 2. After Step 2 they lock and can only go up.</li>
              <li>Money counts only when the funder confirms it and it is in your bank. Money from friends and family counts, but at most half of the total. Your own money does not count.</li>
              <li>Sales must come from real customers (at least 70% strangers), checked by an accountant. Profit is stated by an accountant after every cost.</li>
              <li>A person audits every claim before any refund is paid. A false claim ends the refund. The refund goes back to the payment method you used.</li>
              <li>Payment-gateway fees on the original payment are not refunded by the gateway.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section teal-bg" id="program">
        <div className="wrap">
          <p className="eyebrow light">The programme</p>
          <h2>12 practical steps to raise funds and make money</h2>
          <div className="steps">
            {STEPS.map((g) => (
              <div className={`grp ${g.cls}`} key={g.title}>
                <h3>{g.title}</h3>
                <ol start={g.start}>
                  {g.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <p className="small light">It runs on your own phone or laptop. Tap answers, earn points and levels, and prove each step with real people. No clocks and no deadlines: you move at your own pace.</p>
          <p className="fish">
            Learn to catch the fish and you fill your stomach. <b>Learn to raise funds and you will make money.</b>
          </p>
        </div>
      </section>
    </>
  )
}

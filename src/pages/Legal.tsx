// Project: RAJATSIR (rajatsir-site) | Version: 1.7.0 | Change ID: CHG-RAJATSIR-20261224-LEGAL | Date: 2026-12-24
// Purpose: draws the /terms and /privacy pages from the approved text in src/content/legal.ts. No boxes to tick and no accept button.
import type { ReactElement } from 'react'
import { PRIVACY_TEXT, TERMS_TEXT } from '../content/legal'

/** Turns the plain text into headings, lists and paragraphs, so the wording is kept in one readable place. */
function blocks(text: string): ReactElement[] {
  const out: ReactElement[] = []
  let items: string[] = []
  // A run of "- " lines becomes one list, closed as soon as another kind of line arrives.
  const closeList = () => {
    if (!items.length) return
    out.push(
      <ul key={out.length}>
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>,
    )
    items = []
  }
  for (const line of text.split('\n')) {
    if (line.startsWith('- ')) {
      items.push(line.slice(2))
      continue
    }
    closeList()
    if (line.startsWith('## ')) out.push(<h2 key={out.length}>{line.slice(3)}</h2>)
    else if (line) out.push(<p key={out.length}>{line}</p>)
  }
  closeList()
  return out
}

const page = (title: string, text: string) => (
  <section className="section">
    <div className="wrap legaldoc">
      <h1>{title}</h1>
      {blocks(text)}
    </div>
  </section>
)

export const Terms = () => page('Terms and Conditions', TERMS_TEXT)
export const Privacy = () => page('Privacy Notice', PRIVACY_TEXT)

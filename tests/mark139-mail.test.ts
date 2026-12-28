// The Devanagari mark (owner rule of 2 Dec 2026) is at the top of every e-mail, text and HTML, on both mail routes.
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { markedMail } from '../functions/_lib/mail'

const D = '\u0967\u0969\u096f'

test('every e-mail starts with the mark, in the text part and the HTML part', () => {
  const sent = markedMail('a <b> & c')
  expect(sent.text.startsWith(D + '\n\n')).toBe(true)
  expect(/<body><div [^>]*translate="no"[^>]*text-align:center;font-size:6px;font-weight:700[^>]*>\u0967\u0969\u096f<\/div>/.test(sent.html)).toBe(true)
  expect(sent.html.includes('a &lt;b&gt; &amp; c')).toBe(true)
})

test('both mail routes send through the marked parts', () => {
  for (const p of ['functions/_lib/mail.ts', 'functions/_lib/cf-mail.ts']) {
    const src = readFileSync(p, 'utf8')
    expect(src).toContain('...markedMail(text)')
    expect(src).not.toMatch(/subject: subj,\s*text\b/)
  }
})

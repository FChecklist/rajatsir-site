// The Devanagari mark (owner rule of 2 Dec 2026) is on both mail hand-overs.
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

test('both mail routes add the mark to the text they send', () => {
  for (const p of ['functions/_lib/mail.ts', 'functions/_lib/cf-mail.ts']) {
    expect(readFileSync(p, 'utf8')).toContain('`${text}\\n\\n\\u0967\\u0969\\u096f`')
  }
})

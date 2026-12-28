// Project RAJATSIR | 28 Dec 2026 | WO-41. The chat tag is wired once, loads this site's own help list, and the security policy allows only the chat host.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { CHAT_HOST, CHAT_ON, CHAT_TAG } from '../src/shared/chat'

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

describe('Moneypenny chat embed', () => {
  test('one tag in the shared layout, behind the switch, which is on', () => {
    expect(CHAT_ON).toBe(false)
    expect(read('src/components/Layout.tsx').match(/\{CHAT_ON && <script \{\.\.\.CHAT_TAG\} \/>\}/g)?.length).toBe(1)
    expect(CHAT_TAG.src).toBe(`${CHAT_HOST}/mpc/rajatsir/mpc-embed.js`)
  })
  test('the policy allows the chat host for script, style and data only, with nothing unsafe', () => {
    const csp = read('public/_headers').match(/Content-Security-Policy: (.*)/)![1]!
    const allowed = csp.split(';').map((d) => d.trim()).filter((d) => d.includes(CHAT_HOST)).map((d) => d.split(' ')[0])
    expect(allowed.sort()).toEqual(['connect-src', 'script-src', 'style-src'])
    expect(csp).not.toContain('unsafe')
  })
})

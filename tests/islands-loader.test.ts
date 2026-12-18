/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: tests for the booking/enquiry loader fallback (audit P09-A1, F07): a failed download shows a message with "Try again" and a plain way to reach the owner.
 */
import { describe, expect, test } from 'bun:test'
import { createIslandLoader, islandFallbackHtml } from '../src/lib/islands-loader'
import { CONTACT } from '../src/content/site'
import { readFileSync } from 'node:fs'

describe('1.4.6 F07: the booking code fails to load', () => {
  test('a failed download calls the fallback, and only once even if asked again', async () => {
    let fails = 0
    const load = createIslandLoader(() => Promise.reject(new Error('chunk failed')), () => fails++)
    load()
    load()
    await new Promise((r) => setTimeout(r, 0))
    expect(fails).toBe(1)
  })
  test('a good download does not show the fallback', async () => {
    let fails = 0
    const load = createIslandLoader(() => Promise.resolve({}), () => fails++)
    load()
    await new Promise((r) => setTimeout(r, 0))
    expect(fails).toBe(0)
  })
  test('the fallback has a Try again button and a plain way to reach Rajat Sir, and no loading text', () => {
    const html = islandFallbackHtml()
    expect(html).toContain('data-retry="1"')
    expect(html).toContain('Try again')
    expect(html).toContain(CONTACT.whatsappHref)
    expect(html).toContain(CONTACT.email)
    expect(html).not.toContain('Loading the calendar')
    expect(html).not.toContain('undefined')
  })
  // 1.4.6 (audit P09-B2 m5): the helper is only half of F07; this checks that the page entry point really uses it.
  test('main.tsx wires the loader to the fallback', () => {
    const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8')
    expect(main).toContain("createIslandLoader(() => import('./islands'), () => showIslandFallback(islands))")
  })
})

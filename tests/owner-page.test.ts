// RS-17 and RS-18: the owner's bookings screen holds no data of its own, and /favicon.ico is answered.
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { onRequestGet } from '../functions/api/owner/screen'

test('owner bookings screen: asks for the key, is kept out of search and caches, keeps nothing', async () => {
  const res = onRequestGet()
  expect(res.headers.get('cache-control')).toBe('no-store')
  expect(res.headers.get('x-robots-tag')).toBe('noindex')
  const html = await res.text()
  expect(html).toContain('type="password"')
  expect(html).toContain('\u0967\u0969\u096f')
  const js = readFileSync('public/owner-list.js', 'utf8')
  expect(js).toContain("'/api/owner/bookings'")
  expect(js).not.toMatch(/innerHTML|localStorage|sessionStorage|document\.cookie/)
})

test('/favicon.ico is a real icon file (a browser asks for it on its own)', () => {
  expect([...readFileSync('public/favicon.ico').subarray(0, 4)]).toEqual([0, 0, 1, 0])
})

// Release 1.4.5: startupcoach.rajatsir.com must land on startup.rajatsir.com (path and query kept).
// Project RAJATSIR. Tests the middleware in functions/_middleware.ts directly (no network).
import { describe, expect, test } from 'bun:test'
import { hostRedirect, onRequest } from '../functions/_middleware'

const req = (url: string, method = 'GET') => new Request(url, { method })
const passThrough = () => ({ request: req('https://startup.rajatsir.com/'), next: async () => new Response('page', { status: 200 }) })

describe('host redirect startupcoach to startup (1.4.5)', () => {
  test('GET on the old host gets 301 to the canonical host, path and query kept', async () => {
    const res = hostRedirect(req('https://startupcoach.rajatsir.com/about?x=1&y=2'))
    expect(res?.status).toBe(301)
    expect(res?.headers.get('Location')).toBe('https://startup.rajatsir.com/about?x=1&y=2')
  })

  test('the root path redirects to the canonical root', () => {
    const res = hostRedirect(req('https://startupcoach.rajatsir.com/'))
    expect(res?.headers.get('Location')).toBe('https://startup.rajatsir.com/')
  })

  test('HEAD is also 301', () => {
    expect(hostRedirect(req('https://startupcoach.rajatsir.com/', 'HEAD'))?.status).toBe(301)
  })

  test('a POST to the old host gets 308 so the method and body survive', () => {
    const res = hostRedirect(req('https://startupcoach.rajatsir.com/api/booking', 'POST'))
    expect(res?.status).toBe(308)
    expect(res?.headers.get('Location')).toBe('https://startup.rajatsir.com/api/booking')
    expect(res?.headers.get('Cache-Control')).toBe('no-store')
  })

  test('host name is case-insensitive and a trailing dot is the same host', () => {
    expect(hostRedirect(req('https://StartupCoach.Rajatsir.com/x'))?.status).toBe(301)
    expect(hostRedirect(req('https://startupcoach.rajatsir.com./x'))?.status).toBe(301)
  })

  test('the canonical host is passed on unchanged', async () => {
    expect(hostRedirect(req('https://startup.rajatsir.com/about'))).toBeNull()
    const out = await onRequest(passThrough())
    expect(out.status).toBe(200)
    expect(await out.text()).toBe('page')
  })

  test('a host that only contains the old name is not redirected', () => {
    expect(hostRedirect(req('https://evil-startupcoach.rajatsir.com.example.net/'))).toBeNull()
  })

  test('the middleware redirects the old host without calling next', async () => {
    let called = false
    const ctx = { request: req('https://startupcoach.rajatsir.com/privacy'), next: async () => { called = true; return new Response('x') } }
    const res = await onRequest(ctx)
    expect(res.status).toBe(301)
    expect(called).toBe(false)
  })
})

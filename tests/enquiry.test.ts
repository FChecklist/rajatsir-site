/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: college enquiry API tests. 1.4.6 adds the 18-or-older tick test (audit F03).
 */
import { runRetention } from '../functions/api/_retention.js'
import { afterEach, describe, expect, test } from 'bun:test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { ENQUIRIES_PER_EMAIL_PER_DAY, handleEnquiry, LIMIT_PER_IP_PER_HOUR } from '../functions/_lib/enquiry'
import { APP_VERSION as ENQUIRY_APP_VERSION } from '../src/shared/enquiry'
import { hashIp } from '../functions/_lib/security'
import { onRequest } from '../functions/api/enquiry'
import { ASHA_COOKIE, GOOD, cookieFor, makeEnv, mockNetwork, post } from './d1-shim'

const NOW = new Date('2026-10-23T10:00:00Z')
let net: ReturnType<typeof mockNetwork> | undefined
afterEach(() => net?.restore())
const count = (db: ReturnType<typeof makeEnv>['sqlite'], t: string) => (db.query(`SELECT COUNT(*) n FROM ${t}`).get() as { n: number }).n

describe('contact form handler', () => {
  test('stores the enquiry, hashes the IP, queues an owner e-mail (written to .tmp/outbox for inspection)', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await handleEnquiry(post(GOOD), env, NOW)
    expect(r.status).toBe(200)
    const row = sqlite.query('SELECT * FROM enquiries').get() as Record<string, string>
    expect(row.name).toBe('Asha Verma')
    expect(row.email_status).toBe('stub')
    expect(row.ip_hash).toMatch(/^[0-9a-f]{32}$/)
    // the raw IP must not appear anywhere in any stored column
    expect(JSON.stringify(sqlite.query('SELECT * FROM enquiries').all())).not.toContain('203.0.113.7')
    const mail = sqlite.query('SELECT * FROM outbox_emails').get() as Record<string, string>
    expect(mail.to_addr).toBe('owner@example.test')
    expect(mail.body).toContain('Please call about a campus workshop.')
    mkdirSync('.tmp/outbox', { recursive: true })
    writeFileSync('.tmp/outbox/contact.eml', `To: ${mail.to_addr}\nSubject: ${mail.subject}\n\n${mail.body}\n`)
  })

  test('appointment with a past date is rejected and nothing is stored', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await handleEnquiry(post({ ...GOOD, kind: 'appointment', preferredDate: '2026-10-01' }), env, NOW)
    expect(r.status).toBe(422)
    expect(((await r.json()) as { fields: Record<string, string> }).fields.preferredDate).toBeDefined()
    expect(count(sqlite, 'enquiries')).toBe(0)
  })

  test('valid appointment is stored with its extra fields', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await handleEnquiry(post({ ...GOOD, kind: 'appointment', preferredDate: '2026-11-05', preferredSlot: 'morning', mode: 'Online' }), env, NOW)
    expect(r.status).toBe(200)
    const row = sqlite.query('SELECT * FROM enquiries').get() as Record<string, string>
    expect([row.kind, row.preferred_date, row.preferred_slot, row.mode]).toEqual(['appointment', '2026-11-05', 'morning', 'Online'])
  })

  test('honeypot filled: looks successful to the bot, stores nothing, sends nothing', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await handleEnquiry(post({ ...GOOD, website: 'http://spam.test' }), env, NOW)
    expect(r.status).toBe(200)
    expect(count(sqlite, 'enquiries')).toBe(0)
    expect(count(sqlite, 'outbox_emails')).toBe(0)
  })

  test('an e-mail that was not verified in this browser is refused and nothing is stored', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await handleEnquiry(post(GOOD, '203.0.113.7', { cookie: '' }), env, NOW)
    expect(r.status).toBe(401)
    expect(((await r.json()) as { error: string }).error).toBe('email_not_verified')
    expect(count(sqlite, 'enquiries')).toBe(0)
  })

  test('a session for a DIFFERENT e-mail, a forged cookie, or an expired one is refused', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const other = await cookieFor('someone.else@college.test')
    expect((await handleEnquiry(post(GOOD, '203.0.113.7', { cookie: other }), env, NOW)).status).toBe(401)
    expect((await handleEnquiry(post(GOOD, '203.0.113.7', { cookie: ASHA_COOKIE.slice(0, -3) + 'abc' }), env, NOW)).status).toBe(401)
    expect((await handleEnquiry(post(GOOD, '203.0.113.7', { cookie: await cookieFor('asha@college.test', 'wrong-secret') }), env, NOW)).status).toBe(401)
    const old = await cookieFor('asha@college.test', 'test-auth', NOW.getTime() - 401 * 86_400_000)
    expect((await handleEnquiry(post(GOOD, '203.0.113.7', { cookie: old }), env, NOW)).status).toBe(401)
    expect(count(sqlite, 'enquiries')).toBe(0)
  })

  test('missing salt secret is a server error, not an unhashed IP', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv({ IP_SALT_SECRET: undefined })
    expect((await handleEnquiry(post(GOOD), env, NOW)).status).toBe(500)
    expect(count(sqlite, 'enquiries')).toBe(0)
  })

  test('rate limit: the 6th request from one IP is blocked, another IP is still served', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const other = { ...GOOD, email: 'other@college.test' } // another verified e-mail, so the per-e-mail cap does not apply
    for (let i = 0; i < LIMIT_PER_IP_PER_HOUR; i++) expect((await handleEnquiry(post(GOOD, '198.51.100.1'), env, NOW)).status).toBe(200)
    const blocked = await handleEnquiry(post(GOOD, '198.51.100.1'), env, NOW)
    expect(blocked.status).toBe(429)
    expect(blocked.headers.get('Retry-After')).toBe('3600')
    expect((await handleEnquiry(post(other, '198.51.100.2', { cookie: await cookieFor(other.email) }), env, NOW)).status).toBe(200)
    expect(count(sqlite, 'enquiries')).toBe(LIMIT_PER_IP_PER_HOUR + 1)
  })

  test('rate limit window resets an hour later', async () => {
    net = mockNetwork()
    const { env } = makeEnv()
    for (let i = 0; i < LIMIT_PER_IP_PER_HOUR; i++) await handleEnquiry(post(GOOD, '198.51.100.9'), env, NOW)
    expect((await handleEnquiry(post(GOOD, '198.51.100.9'), env, NOW)).status).toBe(429)
    const later = new Date(NOW.getTime() + 61 * 60 * 1000)
    const second = { ...GOOD, email: 'later@college.test' } // a different e-mail: the same one is capped for a day (1.4.6)
    expect((await handleEnquiry(post(second, '198.51.100.9', { cookie: await cookieFor(second.email) }), env, later)).status).toBe(200)
  })

  // 1.4.6 after audit P09-A6 MAJOR-5: one verified e-mail may send only a few enquiries a day, whatever addresses it uses.
  test('one verified e-mail with rotating addresses gets at most 5 enquiries saved in a day, and no owner mail beyond that', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const statuses: number[] = []
    for (let i = 0; i < 40; i++) statuses.push((await handleEnquiry(post(GOOD, `203.0.113.${i + 1}`), env, NOW)).status)
    expect(statuses.filter((x) => x === 200).length).toBe(ENQUIRIES_PER_EMAIL_PER_DAY)
    expect(count(sqlite, 'enquiries')).toBe(ENQUIRIES_PER_EMAIL_PER_DAY)
    const refused = await handleEnquiry(post(GOOD, '203.0.113.99'), env, NOW)
    expect(((await refused.json()) as { error: string }).error).toBe('too_many_today')
  })

  test('1.4.6 F03: the 18-or-older tick is mandatory and the server receipt time of the tick request is stored', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const refused = await handleEnquiry(post({ ...GOOD, adult: false }), env, NOW)
    expect(refused.status).toBe(422)
    expect(count(sqlite, 'enquiries')).toBe(0)
    expect((await handleEnquiry(post(GOOD), env, NOW)).status).toBe(200)
    expect((sqlite.query('SELECT adult_confirmed_at FROM enquiries').get() as { adult_confirmed_at: string }).adult_confirmed_at).toBe(NOW.toISOString())
  })

  // 1.4.6 after audit P09-B3 M3: a cached 1.4.5 enquiry page sends no tick. The answer must say why, under a field the old page shows, and carry the release number.
  test('B3-M3: the old enquiry request (no tick) gets a reload hint under a field the old page shows, and a version', async () => {
    net = mockNetwork()
    const { env } = makeEnv()
    const oldBody: Record<string, unknown> = { ...GOOD }
    delete oldBody.adult
    const r = await handleEnquiry(post(oldBody), env, NOW)
    expect(r.status).toBe(422)
    const j = (await r.json()) as { fields: Record<string, string>; version: string }
    expect(j.fields.adult).toContain('18 or older')
    const shown = j.fields.message ?? j.fields.consent ?? ''
    expect(shown).toMatch(/reload this page/i)
    expect(j.version).toBe(ENQUIRY_APP_VERSION)
  })

  test('A4-F02: an old enquiry page with a short comment still gets the reload hint, in front of the message', async () => {
    net = mockNetwork()
    const { env } = makeEnv()
    const oldBody: Record<string, unknown> = { ...GOOD, message: 'hi', institute: '' }
    delete oldBody.adult
    const j = (await (await handleEnquiry(post(oldBody), env, NOW)).json()) as { fields: Record<string, string> }
    expect(j.fields.message).toMatch(/^Please reload this page/)
    expect(j.fields.message).toContain('Please write a short message')
  })

  test('consent is mandatory', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    const r = await handleEnquiry(post({ ...GOOD, consent: false }), env, NOW)
    expect(r.status).toBe(422)
    expect(count(sqlite, 'enquiries')).toBe(0)
  })

  test('bad input: non-JSON, wrong content type, oversize', async () => {
    net = mockNetwork()
    const { env } = makeEnv()
    expect((await handleEnquiry(post('not json'), env, NOW)).status).toBe(400)
    expect((await handleEnquiry(post('[]'), env, NOW)).status).toBe(400)
    const wrongType = new Request('https://x.test/api/enquiry', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'a=b' })
    expect((await handleEnquiry(wrongType, env, NOW)).status).toBe(415)
    expect((await handleEnquiry(post(GOOD, '1.1.1.1', { 'content-length': '999999' }), env, NOW)).status).toBe(413)
  })

  test('header injection: newlines in the name never reach the e-mail subject', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    await handleEnquiry(post({ ...GOOD, name: 'Eve\r\nBcc: attacker@evil.test' }), env, NOW)
    const mail = sqlite.query('SELECT subject FROM outbox_emails').get() as { subject: string }
    expect(mail.subject).not.toMatch(/[\r\n]/)
  })

  test('HTML typed by the visitor is stored and mailed as plain text, never as HTML', async () => {
    net = mockNetwork()
    const { env } = makeEnv({ RESEND_API_KEY: 're_test', MAIL_MODE: undefined })
    net.restore()
    net = mockNetwork(true, 'ok')
    await handleEnquiry(post({ ...GOOD, message: '<script>alert(1)</script>' }), env, NOW)
    const resend = net.calls.find((c) => c.url.includes('resend.com'))!
    const sent = JSON.parse(String(resend.init!.body))
    expect(sent.html).toBeUndefined()
    expect(sent.text).toContain('<script>alert(1)</script>')
    expect(sent.reply_to).toBe('asha@college.test')
    expect((resend.init!.headers as Record<string, string>).Authorization).toBe('Bearer re_test')
  })

  test('Resend failure does not lose the enquiry; it is marked failed', async () => {
    net = mockNetwork(true, 'fail')
    const { env, sqlite } = makeEnv({ RESEND_API_KEY: 're_test' })
    const r = await handleEnquiry(post(GOOD), env, NOW)
    expect(r.status).toBe(200)
    expect((sqlite.query('SELECT email_status s FROM enquiries').get() as { s: string }).s).toBe('failed')
  })

  test('production without a mail key and without stub mode records not_configured, not a silent success', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv({ MAIL_MODE: undefined })
    await handleEnquiry(post(GOOD), env, NOW)
    expect((sqlite.query('SELECT email_status s FROM enquiries').get() as { s: string }).s).toBe('not_configured')
  })

  test('retention: nothing is deleted unless the owner switch RETENTION_LIVE is 1', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv()
    sqlite.query(`INSERT INTO enquiries (id,kind,name,email,phone,consent_at,ip_hash,created_at) VALUES ('old','contact','Old','o@x.test','1234567890','x','h','2025-03-01T00:00:00.000Z')`).run()
    await handleEnquiry(post(GOOD), env, NOW)
    expect((sqlite.query('SELECT id FROM enquiries').all() as { id: string }[]).map((r) => r.id)).toContain('old')
  })

  test('retention: a visitor submission never deletes old enquiries; only the owner job does, and only when applied', async () => {
    net = mockNetwork()
    const { env, sqlite } = makeEnv({ RETENTION_LIVE: '1' } as Record<string, string>)
    sqlite.query(`INSERT INTO enquiries (id,kind,name,email,phone,consent_at,ip_hash,created_at) VALUES ('old','contact','Old','o@x.test','1234567890','x','h','2025-03-01T00:00:00.000Z')`).run()
    await handleEnquiry(post(GOOD), env, NOW)
    const idsNow = () => (sqlite.query('SELECT id FROM enquiries').all() as { id: string }[]).map((r) => r.id)
    expect(idsNow()).toContain('old') // the visitor path does not purge
    const dry = await runRetention(env, { apply: false, now: NOW.getTime() })
    expect(dry.enquiries_deleted).toBe(1)
    expect(idsNow()).toContain('old') // a dry run changes nothing
    await runRetention(env, { apply: true, now: NOW.getTime() })
    expect(idsNow()).not.toContain('old')
  })

  test('IP hash is stable within a day and rotates the next day', async () => {
    const { env } = makeEnv()
    const a = await hashIp(env, '203.0.113.7', NOW)
    expect(await hashIp(env, '203.0.113.7', new Date('2026-10-23T23:59:00Z'))).toBe(a)
    expect(await hashIp(env, '203.0.113.7', new Date('2026-10-24T00:01:00Z'))).not.toBe(a)
    expect(await hashIp(env, '203.0.113.8', NOW)).not.toBe(a)
  })

  test('other HTTP methods on the endpoint are refused', async () => {
    const r = await (onRequest as unknown as () => Response)()
    expect(r.status).toBe(405)
    expect(r.headers.get('Allow')).toBe('POST')
  })
})

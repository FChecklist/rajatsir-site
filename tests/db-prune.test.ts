/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the counter table (rate_hits) is pruned: rows whose window ended more than two days ago are deleted (audit P09-A5 F2, P09-B5 M1).
 */
import { describe, expect, test } from 'bun:test'
import { COUNTER_KEEP_SECONDS, PRUNE_EVERY, hit, pruneCounters } from '../functions/_lib/db'
import { makeEnv } from './d1-shim'

const NOW = Date.parse('2026-12-18T10:00:00Z')
const DAY = 86400_000

describe('1.4.6 A5-F2: old counter rows are deleted', () => {
  test('pruneCounters deletes rows older than two days and keeps the rest', async () => {
    const { env, sqlite } = makeEnv()
    const old = Math.floor((NOW - 3 * DAY) / 1000)
    const recent = Math.floor((NOW - DAY / 2) / 1000)
    sqlite.query('INSERT INTO rate_hits (bucket, window_start, hits) VALUES (?1, ?2, 1)').run('a', old)
    sqlite.query('INSERT INTO rate_hits (bucket, window_start, hits) VALUES (?1, ?2, 1)').run('b', recent)
    expect(await pruneCounters(env, NOW)).toBe(1)
    expect((sqlite.query('SELECT bucket FROM rate_hits').all() as { bucket: string }[]).map((r) => r.bucket)).toEqual(['b'])
    expect(COUNTER_KEEP_SECONDS).toBe(2 * 86400)
  })
  test('every PRUNE_EVERY-th counter write also prunes: the table cannot grow past that without a visit to the owner job', async () => {
    const { env, sqlite } = makeEnv()
    for (let i = 0; i < 300; i++) sqlite.query('INSERT INTO rate_hits (bucket, window_start, hits) VALUES (?1, ?2, 1)').run('old' + i, Math.floor((NOW - 5 * DAY) / 1000))
    for (let i = 0; i < PRUNE_EVERY; i++) await hit(env, 'live' + i, 3600, NOW)
    const left = (sqlite.query('SELECT COUNT(*) n FROM rate_hits WHERE bucket LIKE ?1').get('old%') as { n: number }).n
    expect(left).toBe(0)
  })
  test('a hit still returns the right count after pruning', async () => {
    const { env } = makeEnv()
    expect(await hit(env, 'x', 3600, NOW)).toBe(1)
    expect(await hit(env, 'x', 3600, NOW)).toBe(2)
  })
})

// Mobile Lighthouse (default simulated slow-4G + 4x CPU throttling) against the built site.
// Run only under C:/ct/heavy.lock. Usage: node scripts/lighthouse.mjs
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import lighthouse from 'lighthouse'
import * as chromeLauncher from 'chrome-launcher'

const PORT = 8790
const PAGES = ['/', '/pricing', '/privacy', '/terms']
mkdirSync('lighthouse-reports', { recursive: true })

const server = spawn(process.execPath, ['scripts/serve-dist.mjs', String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('serving') && r(undefined))) // it compresses everything first
await new Promise((r) => setTimeout(r, 1500)) // let the machine settle
const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] })
const rows = []
try {
  for (const p of PAGES) {
    const r = await lighthouse(`http://127.0.0.1:${PORT}${p}`, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] })
    const l = r.lhr
    const score = (k) => Math.round(l.categories[k].score * 100)
    const a = (id) => l.audits[id].numericValue
    rows.push({
      page: p,
      perf: score('performance'),
      a11y: score('accessibility'),
      bp: score('best-practices'),
      seo: score('seo'),
      'LCP s': +(a('largest-contentful-paint') / 1000).toFixed(2),
      CLS: +a('cumulative-layout-shift').toFixed(3),
      'TBT ms': Math.round(a('total-blocking-time')),
      'KB': Math.round(a('total-byte-weight') / 1024),
    })
    writeFileSync(`lighthouse-reports/${p === '/' ? 'home' : p.slice(1)}.json`, JSON.stringify(l))
  }
} finally {
  await chrome.kill()
  server.kill()
}
console.table(rows)
writeFileSync('lighthouse-reports/summary.json', JSON.stringify(rows, null, 2))
const bad = rows.filter((r) => r.perf < 95 || r.a11y < 95 || r.bp < 95 || r.seo < 95 || r['LCP s'] > 2.0 || r.CLS >= 0.05)
if (bad.length) { console.error('BUDGET MISSED on:', bad.map((b) => b.page).join(', ')); process.exitCode = 1 }

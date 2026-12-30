// RS-13: makes public/seminar.pdf from the home page's own seminar wording. Run by hand after that wording changes: node scripts/seminar-pdf.mjs
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const src = readFileSync('src/pages/HomeSimple.tsx', 'utf8')
const items = [...src.matchAll(/title: '([^']+)',\s+line: '([^']+)'/g)]
const html = `<body style="font-family:Arial;margin:0"><p>College Online (Seminar) by Rajat Sir</p><h1>Raise Funds Successfully</h1>
<p>A live online series for your students.</p><ol>${items.map((m) => `<li><h3>${m[1]}</h3><p>${m[2]}</p></li>`).join('')}</ol>
<p>Each seminar can be booked on its own, or as the full series.</p>
<h2>Invite Rajat Sir to your college</h2><p>Write to with@rajatsir.com with your college, city, who will attend, and which seminar you want.</p><p>startup.rajatsir.com</p></body>`
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
await page.setContent(html)
await page.pdf({ path: 'public/seminar.pdf', format: 'A4', margin: { top: '18mm', bottom: '18mm', left: '18mm', right: '18mm' } })
await browser.close()

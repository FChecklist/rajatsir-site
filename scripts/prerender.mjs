// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
// Renders every route to static HTML (dist/<page>.html) using the SSR bundle, so crawlers and
// slow phones get real content before any JavaScript runs. React then hydrates on top.
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'

const dist = resolve('dist')
const ssrEntry = resolve('dist-ssr/entry-server.js')
if (!existsSync(ssrEntry)) throw new Error('Run `vite build --ssr` first (bun run build does both).')
const { ROUTES, NOT_FOUND, renderApp, headTags } = await import(pathToFileURL(ssrEntry).href)

let template = readFileSync(resolve(dist, 'index.html'), 'utf8')
if (!template.includes('<!--ssr-app-->') || !template.includes('<!--ssr-head-->')) {
  throw new Error('index.html template lost its placeholders; check vite html minification settings')
}
writeFileSync(resolve(dist, '.template.html'), template)

// Inline the (small) stylesheet so first paint needs no second round trip, and allow exactly that
// content in the Content-Security-Policy through its hash (no 'unsafe-inline').
const link = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/)
if (!link) throw new Error('stylesheet link not found in template')
const css = readFileSync(resolve(dist, link[1].slice(1)), 'utf8')
const cssHash = createHash('sha256').update(css).digest('base64')
// Preload the two fonts used above the fold so text does not wait for the CSS to be parsed first.
const fontPreloads = [/rajdhani-latin-700-normal-[\w-]+\.woff2/, /rubik-latin-400-normal-[\w-]+\.woff2/]
  .map((re) => css.match(re)?.[0])
  .filter(Boolean)
  .map((f) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}">`)
  .join('\n    ')
template = template.replace('<script type="module" crossorigin src=', '<script type="module" crossorigin fetchpriority="low" src=')
template = template.replace(link[0], () => `${fontPreloads}\n    <style>${css}</style>`)
const headersPath = resolve(dist, '_headers')
const headers = readFileSync(headersPath, 'utf8')
if (!headers.includes("style-src 'self'")) throw new Error("_headers lost its style-src directive")
writeFileSync(headersPath, headers.replace("style-src 'self'", `style-src 'self' 'sha256-${cssHash}'`))

const ORIGIN = 'https://startup.rajatsir.com'
const pages = [...ROUTES, NOT_FOUND]
for (const r of pages) {
  const html = template.replace('<!--ssr-head-->', headTags(r)).replace('<!--ssr-app-->', renderApp(r))
  writeFileSync(resolve(dist, r.file), html)
  console.log('prerendered', r.path.padEnd(24), '->', r.file, `(${(html.length / 1024).toFixed(1)} KB)`)
}

const indexable = ROUTES.filter((r) => !r.noindex)
writeFileSync(
  resolve(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable
    .map((r) => `  <url><loc>${ORIGIN}${r.path === '/' ? '/' : r.path}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
)
writeFileSync(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`)
// The unfilled page template is only a working copy: it is not part of the site.
rmSync(resolve(dist, '.template.html'), { force: true })
console.log('sitemap.xml and robots.txt written;', indexable.length, 'indexable pages')

// Renders every route to static HTML (dist/<page>.html) using the SSR bundle, so crawlers and
// slow phones get real content before any JavaScript runs. React then hydrates on top.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const dist = resolve('dist')
const ssrEntry = resolve('dist-ssr/entry-server.js')
if (!existsSync(ssrEntry)) throw new Error('Run `vite build --ssr` first (bun run build does both).')
const { ROUTES, NOT_FOUND, renderApp, headTags } = await import(pathToFileURL(ssrEntry).href)

const template = readFileSync(resolve(dist, 'index.html'), 'utf8')
if (!template.includes('<!--ssr-app-->') || !template.includes('<!--ssr-head-->')) {
  throw new Error('index.html template lost its placeholders; check vite html minification settings')
}
writeFileSync(resolve(dist, '.template.html'), template)

const ORIGIN = 'https://www.rajatsir.com'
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
console.log('sitemap.xml and robots.txt written;', indexable.length, 'indexable pages')

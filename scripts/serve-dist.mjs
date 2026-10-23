// Minimal static server for measuring: serves dist/ with Cloudflare-like clean URLs, long cache for
// hashed assets, and brotli/gzip compression (Cloudflare compresses at the edge; plain file servers do not).
// Usage: node scripts/serve-dist.mjs [port]
import { createServer } from 'node:http'
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { brotliCompressSync, gzipSync } from 'node:zlib'
import { extname, join, normalize } from 'node:path'

const port = Number(process.argv[2] ?? 8790)
const root = normalize(join(process.cwd(), 'dist'))
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain',
}
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.webmanifest', '.svg', '.xml', '.txt'])
const cache = new Map()

createServer((req, res) => {
  let p = decodeURIComponent((req.url ?? '/').split('?')[0])
  if (p === '/') p = '/index.html'
  let file = normalize(join(root, p))
  if (!file.startsWith(root)) { res.writeHead(403).end(); return }
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (existsSync(file + '.html')) file += '.html'
    else { res.writeHead(404, { 'content-type': TYPES['.html'] }).end(readFileSync(join(root, '404.html'))); return }
  }
  const ext = extname(file)
  const headers = {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': p.startsWith('/assets/') || p.startsWith('/img/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
  }
  const ae = String(req.headers['accept-encoding'] ?? '')
  if (COMPRESSIBLE.has(ext) && /br|gzip/.test(ae)) {
    const enc = /br/.test(ae) ? 'br' : 'gzip'
    const key = file + enc
    if (!cache.has(key)) cache.set(key, enc === 'br' ? brotliCompressSync(readFileSync(file)) : gzipSync(readFileSync(file)))
    res.writeHead(200, { ...headers, 'content-encoding': enc, vary: 'accept-encoding' }).end(cache.get(key))
    return
  }
  res.writeHead(200, { ...headers, 'content-length': statSync(file).size })
  createReadStream(file).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`serving dist on http://127.0.0.1:${port}`))

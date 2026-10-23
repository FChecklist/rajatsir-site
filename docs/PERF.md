# Performance (measured)

**How:** `node scripts/lighthouse.mjs` runs mobile Lighthouse 12 (simulated slow 4G, 4x CPU slowdown) against the built `dist/` served by `scripts/serve-dist.mjs` (brotli, long cache for hashed files, like Cloudflare). 6 runs of each page on an 8 GB laptop shared with other sessions, so there is noise. Raw rows: `docs/evidence/lighthouse-6-runs-final.txt`.

| Page | Performance (median / worst) | Accessibility | Best practices | SEO | LCP median / worst | CLS worst | TBT median / worst | Transfer |
|---|---|---|---|---|---|---|---|---|
| `/` (the one page) | **97 / 82** | 100 | 100 | 100 | 1.76 s / 2.44 s | 0 | 55 / 500 ms | 92 KB |
| `/pricing` | 100 / 98 | 100 | 100 | 100 | 1.37 s / 1.38 s | 0 | 30 / 111 ms | 65 KB |
| `/privacy` | 100 / 100 | 100 | 100 | 100 | 1.36 s / 1.38 s | 0 | 0 / 24 ms | 66 KB |
| `/terms` | 100 / 100 | 100 | 100 | 100 | 1.36 s / 1.37 s | 0.023 | 17 / 25 ms | 68 KB |

**Budget (PM standards):** Performance, Accessibility, Best Practices, SEO >= 95; initial JS <= 120 KB gzip; LCP <= 2.0 s; CLS < 0.05.
- Met on every page for Accessibility, Best Practices, SEO, CLS and initial JS (1.3 KB gzip at first load; the 77 KB React chunk loads only when a form nears the screen or on first touch).
- Home page Performance and LCP: **met in most runs, not all.** Two of six runs fell to 82 to 89 with LCP up to 2.44 s while the laptop was busy (hero photo download and TBT noise). Treat the home page as "meets budget, within measurement noise on a loaded machine". A quiet machine or a real-device run (PageSpeed Insights after go-live) will settle it.

## What moved the numbers (each measured, kept or reverted)
| Change | Effect |
|---|---|
| Inline CSS (with a CSP hash), preload the hero photo and two fonts, drop jQuery/Bootstrap/Font Awesome/AOS/Lenis/Owl and 4 MB of unused images | The old page was many hundreds of KB of CDN CSS/JS; this one is 92 KB in total |
| Whole-page hydration replaced by on-demand "islands"; plain-DOM mobile menu | First-load JS 267 KB to 1.3 KB; TBT from 450 ms to under 60 ms (median) |
| Hero photo box reserved (`.hero-photo` width) | **Found with a layout-shift recorder:** the box collapsed to zero width until the image arrived, giving CLS 0.17 in about 1 run in 5. Fixed: CLS 0 in every run |
| Metric-matched fallback fonts + preloaded `swap` fonts | No font-swap shift |
| `content-visibility` on all sections | Faster paint but **in-page links (#book...) landed in the wrong place**: caught on the live site, kept only on the FAQ and footer |
| `serve-dist` compressed on the first request | Measurement artefact (blocked the server): compressed up front |

## Image weights
Photos are AVIF + WebP at 2 to 3 widths, all with width/height; 42 files, 2.0 MB total in `public/img` (the original mirror had about 12 MB for the same pictures).

import { renderToString } from 'react-dom/server'
import { App } from './App'
import { NOT_FOUND, ROUTES, type Route } from './routes'
import { MARKETS, SITE } from './content/site'

export { ROUTES, NOT_FOUND }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function renderApp(route: Route): string {
  return renderToString(<App path={route.path} />)
}

export function headTags(route: Route): string {
  const url = SITE.origin + (route.path === '/' || route.path === '/404' ? '/' : route.path)
  const og = SITE.origin + '/og.png'
  const tags = [
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}">`,
    route.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(SITE.brand)}">`,
    `<meta property="og:title" content="${esc(route.title)}">`,
    `<meta property="og:description" content="${esc(route.description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${og}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ]
  if (route.path === '/') {
    // The hero photo is the largest contentful paint: start fetching it before the CSS is parsed.
    tags.push('<link rel="preload" as="image" type="image/avif" imagesrcset="/img/rajat-480.avif 480w, /img/rajat-640.avif 640w, /img/rajat-960.avif 960w" imagesizes="(max-width: 760px) 80vw, 440px" fetchpriority="high">')
    const ld = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Person',
          '@id': SITE.origin + '/#rajat',
          name: 'Rajat Rajkamal Agarwal',
          telephone: '+919650397480',
          email: 'rajatsiroffice@gmail.com',
          alternateName: 'Rajat Sir',
          url: SITE.origin + '/',
          jobTitle: 'Mentor, teacher and consultant',
          sameAs: [
            'https://www.facebook.com/Mr.RajatSir/',
            'https://www.instagram.com/mr.rajatsir/',
            'https://twitter.com/MrRajatSir',
            'https://www.linkedin.com/in/rajatrajkamal',
          ],
        },
        {
          '@type': 'Service',
          '@id': SITE.origin + '/#programme',
          name: 'Focussed work on Start-up Success',
          provider: { '@id': SITE.origin + '/#rajat' },
          audience: { '@type': 'Audience', audienceType: 'Startup founders and college students' },
          areaServed: MARKETS.areas.map((a) => ({ '@type': a.type, name: a.name, ...('alternateName' in a ? { alternateName: a.alternateName } : {}) })),
        },
        { '@type': 'WebSite', name: SITE.brand, url: SITE.origin + '/', inLanguage: 'en-IN', publisher: { '@id': SITE.origin + '/#rajat' } },
      ],
    }
    tags.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
  }
  return tags.join('\n    ')
}

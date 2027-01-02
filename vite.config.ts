import { defineConfig, loadEnv } from 'vite'
import { sitekeyProblem } from './scripts/sitekey-guard.mjs'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ command, mode, isSsrBuild }) => {
  if (command === 'build' && !isSsrBuild) {
    const problem = sitekeyProblem(loadEnv(mode, process.cwd(), 'VITE_').VITE_TURNSTILE_SITEKEY, process.env.ALLOW_TEST_SITEKEY)
    if (problem) throw new Error('[sitekey guard] ' + problem)
  }
  return {
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: [],
      manifest: {
        id: '/',
        name: 'Rajat Sir, Startup Coach and Student Success Workshop',
        short_name: 'Rajat Sir',
        description: 'Startup coaching by Rajat Sir: a 30-minute founder call. A practical success workshop for colleges.',
        theme_color: '#0E7C6E',
        background_color: '#FFF6E5',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'en-IN',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precached: JS, CSS, fonts and icons. Pages are not precached: they are read from the network first, so a changed or removed
        // page is not kept on a returning visitor's device; the stored copy is used only when there is no connection. Images are cached on first view.
        globPatterns: ['**/*.{js,css,woff2}', 'icons/*.png'],
        cleanupOutdatedCaches: true,
        navigateFallback: null,
        runtimeCaching: [
          {
            // Never /api/ addresses: a sign-in link must not be stored.
            urlPattern: ({ request, url }) => request.mode === 'navigate' && !url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'pages', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 20 } },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: { cacheName: 'images', expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 60 } },
          },
        ],
      },
    }),
  ],
  build: { target: 'es2022', cssCodeSplit: false },
  }
})

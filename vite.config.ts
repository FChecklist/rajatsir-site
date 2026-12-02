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
        description: 'Startup coaching by Rajat Sir: book your 1st discussion. A practical success workshop for colleges.',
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
        // Shell only: HTML pages, JS, CSS, fonts. Images are cached on first view.
        globPatterns: ['**/*.{html,js,css,woff2}', 'icons/*.png'],
        cleanupOutdatedCaches: true,
        navigateFallback: null,
        runtimeCaching: [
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

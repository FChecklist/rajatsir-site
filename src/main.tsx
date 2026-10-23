import { hydrateRoot } from 'react-dom/client'
import '@fontsource/rajdhani/latin-600.css'
import '@fontsource/rajdhani/latin-700.css'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import './styles.css'
import { App } from './App'

// The HTML is already complete and readable. Hydrate (make it interactive) only once the browser is idle,
// or at the first touch/key/click, so JavaScript never competes with the first paint.
let hydrated = false
const hydrate = () => {
  if (hydrated) return
  hydrated = true
  hydrateRoot(document.getElementById('root')!, <App path={window.location.pathname} />)
}
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'focusin'] as const) window.addEventListener(ev, hydrate, { once: true, capture: true, passive: true })
if ('requestIdleCallback' in window) window.requestIdleCallback(hydrate, { timeout: 2500 })
else setTimeout(hydrate, 1200)

// Offline support: register after the page is idle so it never competes with first paint.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const go = () => import('./pwa').then((m) => m.registerPwa())
  if ('requestIdleCallback' in window) window.requestIdleCallback(go)
  else setTimeout(go, 2000)
}

import { hydrateRoot } from 'react-dom/client'
import '@fontsource/rajdhani/latin-600.css'
import '@fontsource/rajdhani/latin-700.css'
import '@fontsource/rubik/latin-400.css'
import '@fontsource/rubik/latin-500.css'
import './styles.css'
import { App } from './App'

hydrateRoot(document.getElementById('root')!, <App path={window.location.pathname} />)

// Offline support: register after the page is idle so it never competes with first paint.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const go = () => import('./pwa').then((m) => m.registerPwa())
  if ('requestIdleCallback' in window) window.requestIdleCallback(go)
  else setTimeout(go, 2000)
}

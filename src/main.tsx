// RAJATSIR 1.7.7 | CHG-RAJATSIR-20261229-REBUILD | 2026-12-29: fixes rebuilt from pull request 24 (see CHANGELOG.md).
// This file is all that loads with the page, and it needs no framework. The HTML is already complete and readable.
// 2 Jan 2027 (owner): no visitor sign-in and no forms, so nothing asks who is signed in and no form code is loaded.
import './styles.css'

// Mobile menu: plain DOM, no framework.
const btn = document.getElementById('menu-btn')
const nav = document.getElementById('nav')
if (btn && nav) {
  const set = (open: boolean) => {
    nav.classList.toggle('open', open)
    btn.setAttribute('aria-expanded', String(open))
  }
  btn.addEventListener('click', () => set(!nav.classList.contains('open')))
  nav.addEventListener('click', () => set(false))
}

// Offline support: register after the page is idle so it never competes with first paint.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const go = () => import('./pwa').then((m) => m.registerPwa())
  if ('requestIdleCallback' in window) window.requestIdleCallback(go)
  else setTimeout(go, 2000)
}

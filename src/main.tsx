/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the first script of every page. 1.4.6 (audit P09-A1, F07): if the booking or enquiry code cannot be downloaded,
 * the form area shows a message with "Try again" and a way to reach Rajat Sir, instead of staying on "Loading the calendar...".
 */
// This file is all that loads with the page, and it needs no framework. The HTML is already complete and readable.
// React is fetched only when a form comes near the screen or the visitor first touches the page.
import './styles.css'
import { createIslandLoader, showIslandFallback } from './lib/islands-loader'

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

// Interactive islands (booking, enquiry): hydrated by a separate chunk.
const islands = document.querySelectorAll('[data-island]')
if (islands.length) {
  // If the code cannot be downloaded, every form shows the fallback message (see src/lib/islands-loader.ts).
  const load = createIslandLoader(() => import('./islands'), () => showIslandFallback(islands))
  const near = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && load(), { rootMargin: '400px' })
  islands.forEach((el) => near.observe(el))
  for (const ev of ['pointerdown', 'keydown', 'touchstart', 'focusin'] as const) window.addEventListener(ev, load, { once: true, capture: true, passive: true })
  // A form pressed before its code has arrived must not submit natively (that would put the visitor's details in the address bar).
  document.addEventListener(
    'submit',
    (e) => {
      const island = (e.target as Element).closest<HTMLElement>('[data-island]')
      if (island && !island.dataset.hydrated) {
        e.preventDefault()
        load()
      }
    },
    true,
  )
}

// Offline support: register after the page is idle so it never competes with first paint.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const go = () => import('./pwa').then((m) => m.registerPwa())
  if ('requestIdleCallback' in window) window.requestIdleCallback(go)
  else setTimeout(go, 2000)
}

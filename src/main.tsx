import { hydrateRoot } from 'react-dom/client'
import './styles.css'
import { createElement, type ComponentType } from 'react'
import { BookingForm } from './components/BookingForm'
import { EnquiryTabs } from './components/EnquiryTabs'
import { SiteHeader } from './components/Layout'

// The HTML is already complete and readable, and most of it never needs JavaScript. Only these "islands" become
// interactive, each hydrated on its own: the menu once the browser is idle, the forms when they come near the screen
// (or at the first touch/key), so JavaScript never competes with the first paint.
const ISLANDS: Record<string, ComponentType<never>> = { header: SiteHeader as ComponentType<never>, booking: BookingForm, enquiry: EnquiryTabs }
const done = new WeakSet<Element>()
const hydrate = (el: HTMLElement) => {
  const C = ISLANDS[el.dataset.island ?? '']
  if (!C || done.has(el)) return
  done.add(el)
  hydrateRoot(el, createElement(C, el.dataset.props ? JSON.parse(el.dataset.props) : {}))
}
const islands = [...document.querySelectorAll<HTMLElement>('[data-island]')]
const near = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (near.unobserve(e.target), hydrate(e.target as HTMLElement))), { rootMargin: '400px' })
islands.filter((el) => el.dataset.island !== 'header').forEach((el) => near.observe(el))
const hydrateAll = () => islands.forEach(hydrate)
for (const ev of ['pointerdown', 'keydown', 'touchstart'] as const) window.addEventListener(ev, hydrateAll, { once: true, capture: true, passive: true })
const header = islands.find((el) => el.dataset.island === 'header')
if (header) {
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => hydrate(header), { timeout: 2500 })
  else setTimeout(() => hydrate(header), 1200)
}

// Offline support: register after the page is idle so it never competes with first paint.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const go = () => import('./pwa').then((m) => m.registerPwa())
  if ('requestIdleCallback' in window) window.requestIdleCallback(go)
  else setTimeout(go, 2000)
}

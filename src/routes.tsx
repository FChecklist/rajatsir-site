/**
 * Project: P09 (rajatsir-site) | Version: 1.4.6 | Change ID: CHG-P09-20261218-001 | Date: 2026-12-18
 * Purpose: the list of pages and their titles and descriptions. 1.4.6: the thank-you description says the message is saved (no promise of a reply).
 */
import type { ReactElement } from 'react'
import { HomeSimple } from './pages/HomeSimple'
import { NotFound, Offline, ThankYou } from './pages/Misc'

export interface Route {
  path: string
  /** output file, relative to dist */
  file: string
  title: string
  description: string
  noindex?: boolean
  element: () => ReactElement
}

export const ROUTES: Route[] = [
  {
    path: '/',
    file: 'index.html',
    title: 'Rajat Sir | Startup Coach and Student Success Workshop',
    description:
      'Startup coaching by Rajat Agarwal, known as Rajat Sir. Founders know what they want, still they are not able to. Why? Book your 1st discussion: a 30-minute call to review your project, deck, and where you are stuck. Focussed work on Start-up Success. For startup founders and college students of West Bengal, Odisha (Orissa), Assam and Bangladesh.',
    element: () => <HomeSimple />,
  },
  {
    path: '/thank-you',
    file: 'thank-you.html',
    title: 'Thank you | Rajat Sir',
    description: 'Your message is saved.',
    noindex: true,
    element: () => <ThankYou />,
  },
  {
    path: '/offline',
    file: 'offline.html',
    title: 'You are offline | Rajat Sir',
    description: 'You are offline. Please check your internet connection and try again.',
    noindex: true,
    element: () => <Offline />,
  },
]

export const NOT_FOUND: Route = {
  path: '/404',
  file: '404.html',
  title: 'Page not found | Rajat Sir',
  description: 'Page not found.',
  noindex: true,
  element: () => <NotFound />,
}

export function findRoute(pathname: string): Route {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ROUTES.find((r) => r.path === p) ?? NOT_FOUND
}

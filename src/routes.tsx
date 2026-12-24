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
      'Startup coach Rajat Agarwal, known as Rajat Sir. College Online Seminars: Raise Funds Successfully, the 4 questions every founder must answer. Startup Founder\'s Consultation: book a 30-minute call to review your project, deck and where you are stuck.',
    element: () => <HomeSimple />,
  },
  {
    path: '/thank-you',
    file: 'thank-you.html',
    title: 'Thank you | Rajat Sir',
    description: 'If you sent a request from this site, it was received.',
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

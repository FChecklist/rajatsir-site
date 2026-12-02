import type { ReactElement } from 'react'
import { Home } from './pages/Home'
import { HomeSimple } from './pages/HomeSimple'
import { LEGACY_HOME } from './content/site'
import { LegalPosition, NotFound, Offline, Pricing, Privacy, Terms, ThankYou } from './pages/Misc'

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
      'Startup coaching by Rajat Agarwal, known as Rajat Sir. Founders know what they want, still they are not able to. Why? Book your 1st discussion: a 30-minute call to review your project, deck, and where you are stuck (₹1,972). Focussed work on Start-up Success. Fees: as per project. For startup founders and college students of West Bengal, Odisha (Orissa), Assam and Bangladesh.',
    element: () => (LEGACY_HOME ? <Home /> : <HomeSimple />),
  },
  {
    path: '/pricing',
    file: 'pricing.html',
    title: 'Pricing: ₹1,972 for your 1st discussion | Rajat Sir, Startup Coach',
    description: 'Your 1st discussion with Rajat Sir, Startup Coach, is 30 minutes and costs ₹1,972. After that, the fee is as per project, agreed before you pay.',
    element: () => <Pricing />,
  },
  {
    path: '/terms',
    file: 'terms.html',
    title: 'Terms and Conditions | Rajat Sir, Startup Coach',
    description: 'Terms and Conditions for booking a 1st discussion with Rajat Sir, Startup Coach: the call, the fee, credit for unused amounts, privacy and law.',
    element: () => <Terms />,
  },
  {
    path: '/legal-position',
    file: 'legal-position.html',
    title: 'Legal Position Statement | Rajat Sir, Startup Coach',
    description: 'Who offers the 1st discussion with Rajat Sir, what is and is not promised, and the law that applies. Issued by IT Services by Rajat Agarwal.',
    element: () => <LegalPosition />,
  },
  {
    path: '/privacy',
    file: 'privacy.html',
    title: 'Privacy Notice | Rajat Sir, Startup Coach',
    description: 'Privacy Notice for the 1st discussion booking, the college enquiry forms and e-mail sign-in: what is kept, why, for how long, who receives it, and your rights.',
    element: () => <Privacy />,
  },
  {
    path: '/thank-you',
    file: 'thank-you.html',
    title: 'Thank you | Rajat Sir',
    description: 'Your message has reached Rajat Sir.',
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

import type { ReactElement } from 'react'
import type { PhoneKind } from './content/site'
import { About } from './pages/About'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { Investors } from './pages/Investors'
import { Appointment, NotFound, Privacy, ThankYou } from './pages/Misc'
import { Services } from './pages/Services'

export interface Route {
  path: string
  /** output file, relative to dist */
  file: string
  title: string
  description: string
  phone: PhoneKind
  noindex?: boolean
  element: () => ReactElement
}

export const ROUTES: Route[] = [
  {
    path: '/',
    file: 'index.html',
    title: 'Student Success Workshop by Rajat Sir',
    description: "India's most practical and effective college students success workshop.",
    phone: 'brochure',
    element: () => <Home />,
  },
  {
    path: '/about',
    file: 'about.html',
    title: 'About Rajat Sir | Student Success Workshop',
    description:
      'Rajat Rajkamal Agarwal: 25+ years leading revenue teams at Airtel, Tata and Ola, now mentoring college student founders in revenue generation and raising funds without investors.',
    phone: 'brochure',
    element: () => <About />,
  },
  {
    path: '/what-investors-want',
    file: 'what-investors-want.html',
    title: 'What Investors Want | 30+30+30 Mentorship by Rajat Sir',
    description:
      'Learn what investors want: a 30-day coaching and lifelong mentorship programme with Rajat Sir covering business plan, cash flow, growth, milestones, documentation and fund raising.',
    phone: 'legacy',
    element: () => <Investors />,
  },
  {
    path: '/services',
    file: 'services.html',
    title: 'What Investors Want: 30+30+30 Day Mentorship | Rajat Sir',
    description:
      'The six parts of the What Investors Want mentorship: investor oriented business plan, cash flow, growth investment, investor milestone, investment documentation and fund raising.',
    phone: 'legacy',
    element: () => <Services />,
  },
  {
    path: '/contact',
    file: 'contact.html',
    title: 'Enroll Now and Contact Rajat Sir',
    description: 'Enroll in the What Investors Want programme or send an enquiry to Rajat Sir. Fees and payment options for Indian and international students.',
    phone: 'legacy',
    element: () => <Contact phone="legacy" />,
  },
  {
    path: '/appointment',
    file: 'appointment.html',
    title: 'Book an Appointment | Rajat Sir',
    description: 'Request a call with Rajat Sir about bringing the student success workshop to your campus.',
    phone: 'brochure',
    element: () => <Appointment />,
  },
  {
    path: '/privacy',
    file: 'privacy.html',
    title: 'Privacy Notice | Rajat Sir',
    description: 'What this site collects through its forms, why, who sees it, and how long it is kept.',
    phone: 'brochure',
    element: () => <Privacy />,
  },
  {
    path: '/thank-you',
    file: 'thank-you.html',
    title: 'Thank you | Rajat Sir',
    description: 'Your message has reached Rajat Sir.',
    phone: 'brochure',
    noindex: true,
    element: () => <ThankYou />,
  },
]

export const NOT_FOUND: Route = {
  path: '/404',
  file: '404.html',
  title: 'Page not found | Rajat Sir',
  description: 'Page not found.',
  phone: 'brochure',
  noindex: true,
  element: () => <NotFound />,
}

export function findRoute(pathname: string): Route {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return ROUTES.find((r) => r.path === p) ?? NOT_FOUND
}

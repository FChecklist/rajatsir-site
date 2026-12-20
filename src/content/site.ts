// Facts for the one-page site.
export const SITE = {
  name: 'Rajat Sir',
  brand: 'Rajat Agarwal, Startup Coach',
  title: 'Rajat Sir | Startup Coach and Student Success Workshop',
  origin: 'https://startup.rajatsir.com',
  tagline: 'Startup coaching for founders and the practical success workshop for college students.',
}

/** Owner order 1 Dec 2026: the programme is focused on these markets. Wording only: no office, visits, partners or local-language claims. */
export const MARKETS = {
  line: 'West Bengal, Odisha (Orissa), Assam and Bangladesh',
  areas: [
    { type: 'AdministrativeArea', name: 'West Bengal' },
    { type: 'AdministrativeArea', name: 'Odisha', alternateName: 'Orissa' },
    { type: 'AdministrativeArea', name: 'Assam' },
    { type: 'Country', name: 'Bangladesh' },
  ],
} as const

// No personal contact details are kept here (removed in 1.4.5.1, see CHANGELOG.md).

/** IT Services by Rajat Agarwal: the business the site is run with; its own policies are linked from the footer. */
export const ITS = 'https://itservices-rajat-agarwal.pages.dev'


export const SOCIAL = [
  { label: 'Facebook', href: 'https://www.facebook.com/Mr.RajatSir/' },
  { label: 'Instagram', href: 'https://www.instagram.com/mr.rajatsir/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/MrRajatSir' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajatrajkamal' },
] as const

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/#programme', label: 'Programme' },
  { href: '/#book', label: 'Book' },
] as const


// Facts for the one-page site. Contact details are the ones on the Startup Coach site and IT Services site.
export const SITE = {
  name: 'Rajat Sir',
  brand: 'Rajat Agarwal, Startup Coach',
  title: 'Rajat Sir | Startup Coach and Student Success Workshop',
  origin: 'https://startupcoach.rajatsir.com',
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

export const CONTACT = {
  email: 'rajatsiroffice@gmail.com',
  phoneDisplay: '(+91) 96503 97480',
  phoneTel: '+919650397480',
  // Opens WhatsApp with a ready first line (owner order 4 Nov 2026).
  // v1.4.0 (RS-7): the line follows the site's current positioning (the 1st discussion), not the old fund-raising line.
  whatsappHref: 'https://wa.me/919650397480?text=Hi%2C%20I%20am%20interested%20in%20the%201st%20discussion%20with%20Rajat%20Sir',
}

/** The website registered with Razorpay; it takes payments and publishes the policies. */
export const ITS = 'https://itservices-rajat-agarwal.pages.dev'

/** The one price on the live site (BOSS ruling 2 Dec 2026): the 1st 30-minute discussion, then "as per project". Written with the rupee sign, never "Rs". */
export const FIRST_DISCUSSION_INR = 1972
/** Only the dormant LEGACY_HOME page (src/pages/Home.tsx) still reads these two; no live page shows them. */
export const PRICE_INR = 19999
export const MAX_STARTUPS = 5

export const SOCIAL = [
  { label: 'Facebook', href: 'https://www.facebook.com/Mr.RajatSir/' },
  { label: 'Instagram', href: 'https://www.instagram.com/mr.rajatsir/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/MrRajatSir' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajatrajkamal' },
] as const

/** v1.1.0 one-page rebuild. Set true to show the earlier long home page again (src/pages/Home.tsx is untouched). */
export const LEGACY_HOME = false

export const NAV = LEGACY_HOME
  ? ([
      { href: '/#founders', label: 'For founders' },
      { href: '/#colleges', label: 'For colleges' },
      { href: '/#about', label: 'About' },
      { href: '/pricing', label: 'Pricing' },
    ] as const)
  : ([
      { href: '/', label: 'Home' },
      { href: '/#programme', label: 'Programme' },
      { href: '/#book', label: 'Book' },
    ] as const)

export const money = (n: number) => '₹' + n.toLocaleString('en-IN')

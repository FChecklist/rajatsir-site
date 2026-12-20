// Facts for the one-page site. Contact details are the ones on the Startup Coach site and IT Services site.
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

/**
 * The owner's personal e-mail, phone and WhatsApp link are not published on any page (1.4.6). Until the owner approves a
 * public contact channel, pages show this placeholder. The owner alert and booker mail keep their own address (functions/_lib/cf-mail.ts).
 */
export const CONTACT_NOTE = 'Contact details: owner to approve.'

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


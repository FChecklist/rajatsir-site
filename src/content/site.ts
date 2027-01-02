// Facts for the one-page site.
export const SITE = {
  name: 'Rajat Sir',
  brand: 'Rajat Agarwal, Startup Coach',
  title: 'Rajat Sir | Startup Coach and Student Success Workshop',
  origin: 'https://startup.rajatsir.com',
  tagline: 'Startup coaching for founders and the practical success workshop for college students.',
}

// No personal contact details are kept here (removed in 1.4.5.1, see CHANGELOG.md).

export const SOCIAL = [
  { label: 'Facebook', href: 'https://www.facebook.com/Mr.RajatSir/' },
  { label: 'Instagram', href: 'https://www.instagram.com/mr.rajatsir/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/MrRajatSir' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajatrajkamal' },
] as const

/**
 * College seminar enquiries (owner order 23 Dec 2026): a college writes to with@rajatsir.com (no phone or chat link is served).
 * The mailbox itself (Cloudflare Email Routing to the owner's inbox) is set up in the Cloudflare dashboard, not in this code. To change the address, edit COLLEGE_EMAIL only.
 */
const COLLEGE_EMAIL = 'with@rajatsir.com'
export const COLLEGE = {
  email: COLLEGE_EMAIL,
  mailtoHref: `mailto:${COLLEGE_EMAIL}?subject=${encodeURIComponent('College seminar: Raise Funds Successfully')}`,
} as const

/** Founder call requests (2 Jan 2027): the site has no sign-in and no booking form, so a founder writes to the same mailbox. */
export const FOUNDER = {
  email: COLLEGE_EMAIL,
  mailtoHref: `mailto:${COLLEGE_EMAIL}?subject=Booking`,
} as const

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/#college', label: 'College Seminar' },
  { href: '/#founder', label: "Startup Founder's" },
  { href: '/#contact', label: 'Contact' },
] as const


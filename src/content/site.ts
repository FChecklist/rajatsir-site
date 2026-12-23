// Facts for the one-page site. Contact details are the ones on the Startup Coach site and IT Services site.
export const SITE = {
  name: 'Rajat Sir',
  brand: 'Rajat Agarwal, Startup Coach',
  title: 'Rajat Sir | Startup Coach and Student Success Workshop',
  origin: 'https://startup.rajatsir.com',
  tagline: 'Startup coaching for founders and the practical success workshop for college students.',
}

export const CONTACT = {
  email: 'rajatsiroffice@gmail.com',
  phoneDisplay: '(+91) 96503 97480',
  phoneTel: '+919650397480',
  // Opens WhatsApp with a ready first line (owner order 4 Nov 2026).
  // v1.4.0 (RS-7): the line follows the site's current positioning (the 1st discussion), not the old fund-raising line.
  whatsappHref: 'https://wa.me/919650397480?text=Hi%2C%20I%20am%20interested%20in%20the%201st%20discussion%20with%20Rajat%20Sir',
}

/** IT Services by Rajat Agarwal: the business the site is run with; its own policies are linked from the footer. */
export const ITS = 'https://itservices-rajat-agarwal.pages.dev'


export const SOCIAL = [
  { label: 'Facebook', href: 'https://www.facebook.com/Mr.RajatSir/' },
  { label: 'Instagram', href: 'https://www.instagram.com/mr.rajatsir/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/MrRajatSir' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajatrajkamal' },
] as const

/**
 * College seminar enquiries (owner order 23 Dec 2026): a college writes to with@rajatsir.com, or opens WhatsApp with a ready first line.
 * The mailbox itself (Cloudflare Email Routing to the owner's inbox) is set up in the Cloudflare dashboard, not in this code. To change the address, edit COLLEGE.email and mailtoHref only.
 */
export const COLLEGE = {
  email: 'with@rajatsir.com',
  mailtoHref: `mailto:with@rajatsir.com?subject=${encodeURIComponent('College seminar: Raise Funds Successfully')}`,
  whatsappHref: 'https://wa.me/919650397480?text=' + encodeURIComponent('Hi, for college seminar'),
} as const

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/#college', label: 'College Seminar' },
  { href: '/#founder', label: "Startup Founder's" },
  { href: '/#contact', label: 'Contact' },
] as const


// Facts for the one-page site. Contact details are the ones on the Startup Coach site and IT Services site.
export const SITE = {
  name: 'Rajat Sir',
  brand: 'Rajat Agarwal, Startup Coach',
  title: 'Rajat Sir | Startup Coach and Student Success Workshop',
  origin: 'https://www.rajatsir.com',
  tagline: 'Startup coaching for founders and the practical success workshop for college students.',
}

export const CONTACT = {
  email: 'rajatsiroffice@gmail.com',
  phoneDisplay: '(+91) 96503 97480',
  phoneTel: '+919650397480',
  // Opens WhatsApp with a ready first line (owner order 4 Nov 2026).
  whatsappHref: 'https://wa.me/919650397480?text=Hi%2C%20I%20am%20interested%20in%20startup%20fund%20raising',
}

/** The website registered with Razorpay; it takes payments and publishes the policies. */
export const ITS = 'https://itservices-rajat-agarwal.pages.dev'

export const PRICE_INR = 19999
export const MAX_STARTUPS = 5

export const SOCIAL = [
  { label: 'Facebook', href: 'https://www.facebook.com/Mr.RajatSir/' },
  { label: 'Instagram', href: 'https://www.instagram.com/mr.rajatsir/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/MrRajatSir' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajatrajkamal' },
] as const

export const NAV = [
  { href: '/#founders', label: 'For founders' },
  { href: '/#colleges', label: 'For colleges' },
  { href: '/#about', label: 'About' },
  { href: '/pricing', label: 'Pricing' },
] as const

export const money = (n: number) => '₹' + n.toLocaleString('en-IN')

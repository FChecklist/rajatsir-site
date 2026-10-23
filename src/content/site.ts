// Facts copied from the original rajatsir.com. Nothing here is invented.
export const SITE = {
  name: 'Rajat Sir',
  title: 'Student Success Workshop by Rajat Sir',
  origin: 'https://www.rajatsir.com',
  tagline: "India's most practical and effective college students success workshop.",
}

/** The original served two generations of pages with two WhatsApp numbers (see docs/DECISIONS.md D-03). */
export const PHONES = {
  brochure: { display: '+91 85277 36611', short: '852 773 6611', wa: '918527736611' },
  legacy: { display: '+91 8527784666', short: '+91 8527784666', wa: '918527784666' },
} as const
export type PhoneKind = keyof typeof PHONES

export const waLink = (kind: PhoneKind) => `https://wa.me/${PHONES[kind].wa}`

export const SOCIAL = [
  { label: 'Facebook', href: 'https://www.facebook.com/Mr.RajatSir/' },
  { label: 'Instagram', href: 'https://www.instagram.com/mr.rajatsir/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/MrRajatSir' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/rajatrajkamal' },
] as const

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/what-investors-want', label: 'What Investors Want' },
  { href: '/contact', label: 'Contact' },
] as const

export const SERVICES = [
  {
    img: 'service-1',
    title: 'INVESTOR ORIENTED BUSINESS PLAN',
    text: 'Investor Oriented Business Plan is your grand master plan with which you want to grow. Investors want to understand how deep is your understanding and how deep your plans are. As your mentor I am help you to design the Business Plan that your Investors want to see.',
  },
  {
    img: 'service-2',
    title: 'CASH FLOW',
    text: 'Every investor wants to understand your business detailed cash flow. Most Start Ups, fail in making a detailed cash flow. As your mentor I help you to make a practical and a detailed cash flow. The amount of money you need is justified only through a proper cash flow.',
  },
  {
    img: 'service-3',
    title: 'GROWTH INVESTMENT',
    text: 'Investors invest in growth, they don’t invest in experiments. As your mentor, I will help you to plan Growth. What has to be presented to Investors for growth. Growth needs a detailed operations analysis and plan of your business.',
  },
  {
    img: 'service-4',
    title: 'INVESTOR MILESTONE',
    text: 'Every investor wants to understand your Milestones. They are not fools. Until your milestones, your cashflow and your growth plans are in sync, no Investor will buy your story. I help you to stitch it together.',
  },
  {
    img: 'service-5',
    title: 'INVESTMENT DOCUMENTATION',
    text: 'Every investment round is different. Are you read with the proper Investment Documentation, it needs preparation, context, business and legal vetting, accounting and above all it should be logical. I as your mentor help you in it.',
  },
  {
    img: 'service-6',
    title: 'FUND RAISING',
    text: 'FUND RAISING needs deep understanding of the network and how to break it. How much you can really raise, from whom you can raise. I as your mentor help you to raise the fund. But Fund raising needs meticulous planning and detailed documentation.',
  },
] as const

export const PAYMENT = {
  indianIntro: 'Join today and embark on the most important journey of your life. Its simple, its easy.',
  indian: 'Indian Students simple one time fees of Rs 15000 + 18% GST = Rs 17,700 only (all taxes included).',
  upi: '9650397480@paytm',
  paytm: '9650397480',
  international: 'International Students (outside India) Simple one time fees of $299 only (all taxes included)',
  paypal: 'https://paypal.me/rajatsir?country.x=IN&locale.x=en_GB',
  swift: [
    ['Account name', 'Rajat Agarwal'],
    ['Bank', 'HDFC Bank Limited'],
    ['Bank Account Number', '00901050187846'],
    ['SWIFT Code', 'HDFCINBB'],
    ['IFSC Code', 'HDFC0000090'],
    ['Bank Branch Address', 'HDFC Bank Limited, Sector 14, Gurugram - 122001, Haryana, India'],
  ],
} as const

/**
 * Project: RAJATSIR (rajatsir-site) | Change ID: CHG-RAJATSIR-20261228-DISCPAY | Date: 2026-12-28
 * Purpose: the price of the first 30-minute discussion, used by the server (which alone decides the amount) and by the page (which only shows it).
 * Owner answers, 28 Dec 2026: India Rs 1,972, outside India US$25. The payment is BUILT BUT SWITCHED OFF (docs/DISCUSSION-PAYMENT.md).
 */

/** First lock, in the code: the live Terms say no payment is taken on this website. Set to true only in the same change that publishes the new Terms wording, after the owner's separate yes. */
export const TERMS_ALLOW_PAYMENT: boolean = false

export type Currency = 'INR' | 'USD'

/** Amounts in the smallest unit (paise, cents). Never taken from the browser. */
export const DISCUSSION_PRICE: Record<Currency, { amountMinor: number; label: string }> = {
  INR: { amountMinor: 197_200, label: 'Rs 1,972' },
  USD: { amountMinor: 2_500, label: 'US$25' },
}

/** The same rule the other products use: India pays in rupees, every other country in US dollars. */
export const currencyForCountry = (country: string): Currency => (country === 'IN' ? 'INR' : 'USD')

/** The IT Services page in which the payment window runs. The payment is taken by IT Services by Rajat Agarwal. */
export const PAY_FRAME_URL = 'https://itservices-rajat-agarwal.pages.dev/payframe/'

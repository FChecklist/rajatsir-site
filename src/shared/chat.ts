// Project RAJATSIR | 28 Dec 2026 | WO-41 (owner answer D-03 A, REG-S1003). Moneypenny Chat, one tag per page.
// ON from 1.7.6 (28 Dec 2026, default A, reversible): the chat has its own short help list made from this site's published text,
// served by Moneypenny 0.5.13 from /mpc/rajatsir/. Until that release is live the address does not answer and no chat shows.
export const CHAT_ON: boolean = true
export const CHAT_HOST = 'https://moneypenny.corporatetambola.com'
/** Attributes of the single script tag. The visitor role is enough: this site has no player screen. */
export const CHAT_TAG = {
  src: `${CHAT_HOST}/mpc/rajatsir/mpc-embed.js`,
  defer: true,
  'data-site': 'home',
  'data-role': 'visitor',
  'data-ask': '/#contact',
} as const

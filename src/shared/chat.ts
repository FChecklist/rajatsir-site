// Project RAJATSIR | 28 Dec 2026 | WO-41 (owner answer D-03 A, REG-S1003). Moneypenny Chat, one tag per page.
// OFF until the owner chooses what the chat says on this site: the Moneypenny help list today is about company games, not coaching.
export const CHAT_ON: boolean = false
export const CHAT_HOST = 'https://moneypenny.corporatetambola.com'
/** Attributes of the single script tag. The visitor role is enough: this site has no player screen. */
export const CHAT_TAG = {
  src: `${CHAT_HOST}/mpc/mpc-embed.js`,
  defer: true,
  'data-site': 'home',
  'data-role': 'visitor',
  'data-ask': '/#college',
} as const

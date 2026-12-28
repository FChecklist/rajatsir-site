// One shared "which e-mail is signed in" for every interactive part of the page.
// The page is plain HTML; only a few islands (menu, booking, enquiry) become interactive, each as its own React root,
// so they share state through this tiny store instead of a React context.
import { useSyncExternalStore } from 'react'
import { withAuthLock } from './auth-lock'

let email: string | null = null
let started = false
const listeners = new Set<() => void>()

export const getEmail = () => email
export function setEmail(e: string | null) {
  email = e
  listeners.forEach((l) => l())
}

export async function whoAmI(): Promise<string | null> {
  try {
    const r = await withAuthLock('shared', () => fetch('/api/auth/me', { cache: 'no-store' })) // also renews the year-long cookie
    return ((await r.json()) as { email: string | null }).email
  } catch {
    return null
  }
}

function start() {
  if (started || typeof window === 'undefined') return
  started = true
  const refresh = () => void whoAmI().then(setEmail)
  refresh()
  window.addEventListener('focus', refresh) // the sign-in link may have been opened in another tab
}

function subscribe(l: () => void) {
  start()
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useVerifiedEmail = () => ({ email: useSyncExternalStore(subscribe, getEmail, () => null), setEmail })

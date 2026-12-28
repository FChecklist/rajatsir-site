// "Who am I" renews the sign-in cookie and "Log out" removes it. Without a lock, an answer to "who am I" that arrives
// after a Log out in another tab would set the cookie again. Many "who am I" calls may run together; Log out runs alone.
export function withAuthLock<T>(mode: 'shared' | 'exclusive', run: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  return locks ? (locks.request('rs-auth', { mode }, run) as Promise<T>) : run() // old browsers: as before
}

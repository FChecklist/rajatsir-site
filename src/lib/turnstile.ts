// Cloudflare Turnstile (free bot check), loaded only when a visitor starts to use a form.
declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void }
  }
}

export const SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY ?? '1x00000000000000000000AA' // Cloudflare's public always-pass TEST key

let scriptPromise: Promise<void> | undefined
export function loadTurnstile(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      scriptPromise = undefined // a failed load (poor connection) may be tried again
      s.remove()
      reject(new Error('turnstile'))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

import { registerSW } from 'virtual:pwa-register'

/** Registers the service worker and shows a small "new version" prompt (plain DOM, no React). */
export function registerPwa() {
  const update = registerSW({
    onNeedRefresh() {
      if (document.getElementById('pwa-toast')) return
      const t = document.createElement('div')
      t.id = 'pwa-toast'
      t.setAttribute('role', 'status')
      t.innerHTML = '<span>A new version is ready.</span> <button type="button" id="pwa-reload">Reload</button> <button type="button" id="pwa-later">Later</button>'
      document.body.appendChild(t)
      t.querySelector('#pwa-reload')!.addEventListener('click', () => update(true))
      t.querySelector('#pwa-later')!.addEventListener('click', () => t.remove())
    },
  })
}

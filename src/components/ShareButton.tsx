// RAJATSIR 1.7.12 | CHG-RAJATSIR-20261230-RSSTEPS | 2026-12-30: RS-13.
// Purpose: share a ready message (WhatsApp or any app on the phone). Where the browser cannot share, the message is copied.
import { useState } from 'react'

const MESSAGE = 'Rajat Sir, Startup Coach: a live online seminar series for colleges and a 30-minute call for founders. https://startup.rajatsir.com/'

export function ShareButton() {
  const [said, setSaid] = useState('')
  async function share() {
    try {
      if (navigator.share) await navigator.share({ text: MESSAGE })
      else {
        await navigator.clipboard.writeText(MESSAGE)
        setSaid('Message copied.')
      }
    } catch (e) {
      // Closing the share sheet is not an error.
      if ((e as Error).name !== 'AbortError') setSaid(MESSAGE)
    }
  }
  return (
    <>
      <button type="button" className="btn btn-ghost" onClick={share}>Share</button>
      <span role="status">{said}</span>
    </>
  )
}

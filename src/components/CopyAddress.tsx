// RAJATSIR 1.7.11 | CHG-RAJATSIR-20261230-RSURGENT | 2026-12-30: RS-03 (part).
// Purpose: on a shared or lab computer the e-mail link may open nothing, so the college can copy the address instead.
import { useState } from 'react'
import { COLLEGE } from '../content/site'

export function CopyAddress() {
  const [said, setSaid] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(COLLEGE.email)
      setSaid('Address copied.')
    } catch {
      // Some browsers block copying: the address is shown so it can be typed or selected by hand.
      setSaid(`Copying did not work. The address is ${COLLEGE.email}`)
    }
  }
  return (
    <>
      <button type="button" className="btn" onClick={copy}>
        Copy address
      </button>
      <span role="status">{said}</span>
    </>
  )
}

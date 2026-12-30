// Loaded on demand (see main.tsx). Hydrates each interactive island on its own.
import { useEffect, type ComponentType, type ReactNode } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { EnquiryTabs } from './components/EnquiryTabs'
import { CallBooking } from './components/CallBooking'
import { CopyAddress } from './components/CopyAddress'
import { ShareButton } from './components/ShareButton'

const ISLANDS: Record<string, ComponentType> = { enquiry: EnquiryTabs, call: CallBooking, copy: CopyAddress, share: ShareButton }

/** Marks the island as live, so the page knows a form press will be handled (see the submit guard in main.tsx). */
function Live({ el, children }: { el: HTMLElement; children: ReactNode }) {
  useEffect(() => {
    el.dataset.hydrated = '1'
  }, [el])
  return children
}

document.querySelectorAll<HTMLElement>('[data-island]').forEach((el) => {
  const C = ISLANDS[el.dataset.island ?? '']
  if (C) {
    hydrateRoot(
      el,
      <Live el={el}>
        <C />
      </Live>,
    )
  }
})

import { useState } from 'react'
import { EnquiryForm } from './EnquiryForm'

/** One form area, two purposes: a general enquiry or an appointment request. */
export function EnquiryTabs() {
  const [kind, setKind] = useState<'contact' | 'appointment'>('contact')
  return (
    <>
      <div className="tabs" role="group" aria-label="What would you like to do?">
        <button type="button" className={kind === 'contact' ? 'tab on' : 'tab'} aria-pressed={kind === 'contact'} onClick={() => setKind('contact')}>
          Send an enquiry
        </button>
        <button type="button" className={kind === 'appointment' ? 'tab on' : 'tab'} aria-pressed={kind === 'appointment'} onClick={() => setKind('appointment')}>
          Book an appointment
        </button>
      </div>
      <EnquiryForm key={kind} kind={kind} id={kind === 'appointment' ? 'appointment' : 'enquiry'} />
    </>
  )
}

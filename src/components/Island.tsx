import type { ReactNode } from 'react'

/**
 * Marks a part of the page that becomes interactive in the browser. Everything outside an island is static HTML
 * that never runs JavaScript. main.tsx finds these markers and hydrates each one on its own.
 */
export function Island({ name, props, children }: { name: string; props?: Record<string, string>; children: ReactNode }) {
  return (
    <div className="island" data-island={name} data-props={props ? JSON.stringify(props) : undefined}>
      {children}
    </div>
  )
}

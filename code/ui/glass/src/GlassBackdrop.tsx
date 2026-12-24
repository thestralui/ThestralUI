'use client'

import type { ReactNode } from 'react'

export type GlassBackdropProps = { content: ReactNode; children: ReactNode }

/** Content behind sibling surfaces that should sample it for blur. */
export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  // CSS backdrop-filter samples preceding siblings directly on the web.
  return (
    <>
      {content}
      {children}
    </>
  )
}

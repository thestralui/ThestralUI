import { createElement, Fragment, type ReactNode } from 'react'

export type GlassBackdropProps = { content: ReactNode; children: ReactNode }

/** Content behind sibling surfaces that should sample it for blur. */
export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  return createElement(Fragment, null, content, children)
}

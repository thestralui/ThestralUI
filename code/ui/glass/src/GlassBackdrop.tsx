'use client'

import type { ReactNode } from 'react'
import { View } from '@thestralui/core'

export type GlassBackdropProps = { content: ReactNode; children: ReactNode }

/** Content behind sibling surfaces that should sample it for blur. */
export function GlassBackdrop({ content, children }: GlassBackdropProps) {
  return (
    <>
      <View flex={1}>{content}</View>
      {children}
    </>
  )
}

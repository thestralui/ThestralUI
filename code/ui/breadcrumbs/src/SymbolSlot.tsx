import { systemAdvances } from './symbolMetrics'
import { styled, useDidFinishSSR } from '@thestralui/core'
import { SizableText, type SizableTextProps } from '@thestralui/text'
import type { ReactNode } from 'react'

// Keep web indicators on the text line independently of their ink and hit area.
const Frame = styled(SizableText, {
  render: 'div',
  display: 'flex',
  position: 'relative',
  height: '1lh',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'visible',
})

export function SymbolSlot({
  kind,
  size,
  children,
}: {
  kind: 'separator' | 'overflow'
  size: SizableTextProps['size']
  children: ReactNode
}) {
  const hydrated = useDidFinishSSR()
  const advances = systemAdvances(hydrated ? globalThis.navigator : undefined)
  return (
    <Frame
      size={size}
      width={advances[kind]}
      aria-hidden={kind === 'separator' || undefined}
    >
      {children}
    </Frame>
  )
}

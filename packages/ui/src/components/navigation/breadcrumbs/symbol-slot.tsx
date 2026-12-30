import { htmlTemplates } from '../../../styling/html/htmlHosts'

import { systemAdvances } from '../../../runtime/ports/symbol-metrics'
import { styled } from '../../../styling/styled'
import { useDidFinishSSR } from '../../../runtime/hydration'
import { SizableText, type SizableTextProps } from '../../typography/text'
import type { ReactNode } from 'react'

// Keep web indicators on the text line independently of their ink and hit area.
const Frame = styled(SizableText, {
  render: htmlTemplates.div.type,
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
  const advances = systemAdvances(hydrated)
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

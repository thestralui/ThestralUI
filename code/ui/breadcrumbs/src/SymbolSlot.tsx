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

// Match the inline advances of the system type used for breadcrumb labels.
// Apple's optical sizes narrow the ellipsis. Gecko's Linux punctuation
// fallback has a wider chevron than the standard one-third-em advance.
const standard = { separator: '0.334em', overflow: '1em' }
const apple = { separator: 'calc(0.364em + 1px)', overflow: '0.771em' }
const linuxGecko = { ...standard, separator: '0.3828em' }

function systemAdvances(browser?: Navigator) {
  if (!browser) return standard
  if (/Mac|iPhone|iPad|iPod/.test(browser.platform)) return apple
  if (/Linux/.test(browser.platform) && browser.userAgent.includes('Firefox/')) {
    return linuxGecko
  }
  return standard
}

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

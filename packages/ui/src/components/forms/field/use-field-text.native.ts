import { renderedText } from '../../../runtime/ports/text-layout'
import { announce } from '../../../runtime/ports/announcements'
import { AccessibilityInfo } from '../../../styling/ports/native-host'
import type { RNTextProps } from '../../../styling/types/RNExclusiveTypes'
import { useEffect, useState, type ReactNode } from 'react'

// Translation components can produce words that are absent from their authored
// children. React Native reports the rendered text, including locale changes.
export function useFieldText(
  children: ReactNode,
  label: string | undefined,
  authored: string | undefined,
  onTextLayout: RNTextProps['onTextLayout']
) {
  const [layout, setLayout] = useState<{ children: ReactNode; text: string }>()
  const collect: RNTextProps['onTextLayout'] = (event) => {
    const text = renderedText(event)
    setLayout((previous) =>
      previous && previous.children === children && previous.text === text
        ? previous
        : { children, text }
    )
    onTextLayout?.(event)
  }
  return {
    text: label ?? (layout && layout.children === children ? layout.text : authored),
    onTextLayout:
      label || typeof children === 'string' || typeof children === 'number'
        ? onTextLayout
        : collect,
  }
}

export function useErrorAnnouncement(message?: string) {
  useEffect(() => {
    if (message) announce(AccessibilityInfo, message)
  }, [message])
}

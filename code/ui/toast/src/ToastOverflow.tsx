import { View, type ThestralUIElement } from '@thestralui/core'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

export type ToastOverflowProps = {
  children: ReactNode
  height: number
  available: number
  bottom: boolean
}

export function ToastOverflow({
  children,
  height,
  available,
  bottom,
}: ToastOverflowProps) {
  const ref = useRef<ThestralUIElement>(null)
  useLayoutEffect(() => {
    if (bottom && ref.current instanceof HTMLElement)
      ref.current.scrollTop = ref.current.scrollHeight
  }, [bottom, height])
  return (
    <View ref={ref} style={{ overflowY: 'auto', maxHeight: available }}>
      <View position="relative" flexShrink={0} height={height}>
        {children}
      </View>
    </View>
  )
}

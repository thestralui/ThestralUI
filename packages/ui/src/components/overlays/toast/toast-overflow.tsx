import { revealToastBottom } from '../../../runtime/ports/toast-viewport'
import { View } from '../../../styling/types/native-view'
import { type ThestralUIElement } from '../../../styling/types/types'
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
    if (bottom) revealToastBottom(ref.current)
  }, [bottom, height])
  return (
    <View ref={ref} style={{ overflowY: 'auto', maxHeight: available }}>
      <View position="relative" flexShrink={0} height={height}>
        {children}
      </View>
    </View>
  )
}

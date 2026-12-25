import { useRef } from 'react'
import { ScrollView } from '@thestralui/scroll-view'
import type { ToastOverflowProps } from './ToastOverflow'

export function ToastOverflow({
  children,
  height,
  available,
  bottom,
}: ToastOverflowProps) {
  const ref = useRef<ScrollView>(null)
  return (
    <ScrollView
      ref={ref}
      style={{ maxHeight: available }}
      contentContainerStyle={{ minHeight: height }}
      onContentSizeChange={() => {
        if (bottom) ref.current?.scrollToEnd({ animated: false })
      }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  )
}

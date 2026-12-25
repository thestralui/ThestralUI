import { useRef, type ComponentRef } from 'react'
import { ScrollView } from 'react-native'
import type { ToastOverflowProps } from './ToastOverflow'

export function ToastOverflow({
  children,
  height,
  available,
  bottom,
}: ToastOverflowProps) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null)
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

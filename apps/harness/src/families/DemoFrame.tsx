import type { ReactNode } from 'react'
import { ScrollView, YStack } from 'thestralui'

export function DemoFrame({
  children,
  scrollTestID,
  automaticallyAdjustKeyboardInsets,
  gap,
  maxWidth = 440,
  padding = 16,
}: {
  children: ReactNode
  scrollTestID?: string
  automaticallyAdjustKeyboardInsets?: boolean
  gap?: number
  maxWidth?: number | '100%'
  padding?: number
}) {
  const content = (
    <YStack width="100%" maxWidth={maxWidth} padding={padding} gap={gap}>
      {children}
    </YStack>
  )
  if (!scrollTestID) return content
  return (
    <ScrollView
      testID={scrollTestID}
      automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets}
      keyboardShouldPersistTaps="handled"
      width="100%"
      flex={1}
    >
      {content}
    </ScrollView>
  )
}

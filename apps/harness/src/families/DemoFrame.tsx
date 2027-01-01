import type { ReactNode } from 'react'
import { YStack } from 'thestralui'

export function DemoFrame({
  children,
  gap,
  maxWidth = 440,
  padding = 16,
}: {
  children: ReactNode
  gap?: number
  maxWidth?: number | '100%'
  padding?: number
}) {
  return (
    <YStack width="100%" maxWidth={maxWidth} padding={padding} gap={gap}>
      {children}
    </YStack>
  )
}

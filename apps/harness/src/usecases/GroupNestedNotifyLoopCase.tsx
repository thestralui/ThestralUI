import { useState, type ReactNode } from 'react'
import { Text, YStack } from 'thestralui'

export function GroupNestedNotifyLoopCase() {
  const [active, update] = useState(false)
  let subtree: ReactNode = (
    <Text testID="nested-group-ready">{active ? 'active' : 'idle'}</Text>
  )
  for (let level = 64; level >= 0; level--) {
    const parent =
      level === 0
        ? undefined
        : (`group-press/nested-${level - 1}:${active ? 0.96 : 0.95}` as const)
    subtree = (
      <YStack group={`nested-${level}`} opacity={parent}>
        {subtree}
      </YStack>
    )
  }
  return (
    <YStack
      testID="nested-group-root"
      group="root"
      opacity="press:0.9"
      onPress={() => update(!active)}
    >
      {subtree}
    </YStack>
  )
}

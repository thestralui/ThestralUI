import { StackZIndexRoot, useStackedZIndex } from '@thestralui/z-index-stack'
import { Text, YStack } from 'thestralui'

function Layer({ name }: { name: string }) {
  const rank = useStackedZIndex({ stackZIndex: true })
  return (
    <Text>
      {name} · {rank}
    </Text>
  )
}

export function StackZIndexRootFixture() {
  return (
    <YStack gap="2">
      <StackZIndexRoot>
        <Layer name="Left pane, first overlay" />
        <Layer name="Left pane, second overlay" />
      </StackZIndexRoot>
      <StackZIndexRoot>
        <Layer name="Right pane, first overlay" />
      </StackZIndexRoot>
    </YStack>
  )
}

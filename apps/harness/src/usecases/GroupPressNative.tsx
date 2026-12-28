import { useState } from 'react'
import { styled, Text, View, XStack, YStack } from 'thestralui'

const BasicChild = styled(View, {
  width: 150,
  height: 60,
  items: 'center',
  justify: 'center',
  bg: 'blue-600 group-press:red-600',
})
const QuickChild = styled(BasicChild, { transition: 'quick' })
const NamedChild = styled(View, {
  width: 150,
  height: 60,
  items: 'center',
  justify: 'center',
  bg: 'blue-600 group-press/testy:red-600',
})
const NamedQuickChild = styled(NamedChild, { transition: 'quick' })

function GroupSample({
  named,
  animated,
  index,
}: {
  named?: boolean
  animated?: boolean
  index: number
}) {
  const [counts, record] = useState({ starts: 0, ends: 0, down: false })
  const scope = named ? 'named-group' : 'group'
  const transition = animated ? 'with-transition' : 'no-transition'
  const Child = named
    ? animated
      ? NamedQuickChild
      : NamedChild
    : animated
      ? QuickChild
      : BasicChild
  return (
    <YStack gap="1">
      <Text>
        {scope} / {transition}
      </Text>
      <YStack
        group={named ? 'testy' : true}
        bg="gray-200"
        padding="2"
        testID={`${scope}-${transition}`}
        onPressIn={() =>
          record((previous) => ({ ...previous, starts: previous.starts + 1, down: true }))
        }
        onPressOut={() =>
          record((previous) => ({ ...previous, ends: previous.ends + 1, down: false }))
        }
      >
        <Child testID={`${scope}-child-${transition}`}>
          <Text color="white">Press target</Text>
        </Child>
      </YStack>
      <XStack gap="2">
        <Text testID={`group${index}-press-in`}>In: {counts.starts}</Text>
        <Text testID={`group${index}-press-out`}>Out: {counts.ends}</Text>
        <Text testID={`group${index}-is-pressed`}>P: {counts.down ? 'Y' : 'N'}</Text>
      </XStack>
    </YStack>
  )
}
export function GroupPressNative() {
  return (
    <YStack testID="group-press-native-root" padding="3" gap="3">
      <GroupSample index={1} />
      <GroupSample index={2} animated />
      <GroupSample index={3} named />
      <GroupSample index={4} named animated />
    </YStack>
  )
}

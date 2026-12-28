import { ScrollView } from '@thestralui/scroll-view'
import { useRef, useState } from 'react'
import { Text, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

const commands = [
  ['scroll-to-btn', 'Scroll 200px'],
  ['scroll-to-end-btn', 'Scroll to end'],
  ['get-node-btn', 'Inspect node'],
] as const

export function ScrollViewRefCase() {
  const viewport = useRef<ScrollView>(null)
  const [message, report] = useState('ready')
  function execute(command: string) {
    const node = viewport.current
    if (command === 'get-node-btn') {
      if (!node?.getScrollableNode) return report('no-getScrollableNode-method')
      const target = node.getScrollableNode()
      report(
        typeof HTMLElement !== 'undefined' && target instanceof HTMLElement
          ? 'got-scrollable-node'
          : 'invalid-node'
      )
    } else if (command === 'scroll-to-end-btn') {
      if (!node?.scrollToEnd) return report('no-scrollToEnd-method')
      node.scrollToEnd({ animated: false })
      report('scrolled-to-end')
    } else {
      if (!node?.scrollTo) return report('no-scrollTo-method')
      node.scrollTo({ x: 0, y: 200, animated: false })
      report('scrolled-to-200')
    }
  }
  return (
    <YStack height={400} margin="4" gap="2">
      <XStack gap="2" flexWrap="wrap">
        {commands.map(([id, label]) => (
          <Button key={id} id={id} testID={id} size="sm" onPress={() => execute(id)}>
            {label}
          </Button>
        ))}
      </XStack>
      <Text testID="status" id="status">
        {message}
      </Text>
      <ScrollView
        ref={viewport}
        flex={1}
        id="test-scrollview"
        testID="test-scrollview"
        bg="background"
      >
        {Array.from({ length: 50 }, (_, row) => (
          <Text padding="2" key={row} id={`item-${row}`}>
            Row {row}
          </Text>
        ))}
      </ScrollView>
    </YStack>
  )
}

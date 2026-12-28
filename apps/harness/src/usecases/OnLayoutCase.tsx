import { useCallback, useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import { Text, View, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

function useGeometry(name: string) {
  const [sample, setSample] = useState({ shape: '0x0@0,0', events: 0 })
  const record = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const { x, y, height, width } = layout
    const shape = `${Math.round(width)}x${Math.round(height)}@${Math.round(x)},${Math.round(y)}`
    setSample((prev) => ({ shape, events: prev.events + 1 }))
  }, [])
  return { record, text: `${name}:${sample.shape}#${sample.events}` }
}
const switches = { move: false, resize: false, parent: false, mount: true, swap: false }
export function OnLayoutCase() {
  const first = useGeometry('A')
  const second = useGeometry('B')
  const [active, update] = useState(switches)
  const flip = (key: keyof typeof switches) =>
    update((prior) => ({ ...prior, [key]: !prior[key] }))
  const width = active.resize ? 180 : 120
  const height = active.resize ? 80 : 60
  const offset = active.move ? 100 : 0
  return (
    <YStack padding="4" gap="3">
      <XStack gap="2" flexWrap="wrap">
        <Button size="sm" testID="btn-move" onPress={() => flip('move')}>
          Move target
        </Button>
        <Button size="sm" testID="btn-resize" onPress={() => flip('resize')}>
          Resize target
        </Button>
        <Button size="sm" testID="btn-parent-resize" onPress={() => flip('parent')}>
          Resize parent
        </Button>
        <Button size="sm" testID="btn-toggle-mount" onPress={() => flip('mount')}>
          Mount target
        </Button>
        <Button size="sm" testID="btn-swap" onPress={() => flip('swap')}>
          Replace target
        </Button>
      </XStack>
      <Text testID="layout-a">{first.text}</Text>
      <Text testID="layout-b">{second.text}</Text>
      <View
        testID="parent-a"
        width={active.parent ? 300 : 500}
        height={200}
        position="relative"
        bg="background-hover"
      >
        {active.mount &&
          (active.swap ? (
            <View
              key="replacement"
              testID="box-a"
              onLayout={first.record}
              width={width}
              height={height}
              ml={offset}
              bg="blue-400"
            />
          ) : (
            <View
              key="original"
              testID="box-a"
              onLayout={first.record}
              width={width}
              height={height}
              ml={offset}
              bg="red-400"
            />
          ))}
      </View>
      <View
        testID="parent-b"
        width={400}
        height={150}
        position="relative"
        bg="background-hover"
      >
        <View
          testID="box-b"
          width={200}
          height={50}
          bg="green-400"
          onLayout={second.record}
        />
      </View>
    </YStack>
  )
}

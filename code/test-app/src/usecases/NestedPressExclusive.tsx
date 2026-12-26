import { useState } from 'react'
import { Pressable, ScrollView } from '../components/fixtureHosts'
import { Text, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

const initial = {
  solo: 0,
  soloIn: 0,
  soloOut: 0,
  child: 0,
  childIn: 0,
  childOut: 0,
  parent: 0,
}
export function NestedPressExclusive() {
  const [counts, setCounts] = useState(initial)
  const [last, setLast] = useState('none')
  const [nested, setNested] = useState({ outer: 0, inner: 0 })
  function hit(key: keyof typeof initial) {
    setCounts((prior) => ({ ...prior, [key]: prior[key] + 1 }))
    if (key === 'child' || key === 'parent') setLast(key)
  }
  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
      <YStack gap="3" padding="4" testID="nested-press-root">
        <Text fontSize="5">Press ownership</Text>
        <Button
          testID="thestralui-button-solo"
          onPressIn={() => hit('soloIn')}
          onPressOut={() => hit('soloOut')}
          onPress={() => hit('solo')}
        >
          Standalone target
        </Button>
        <XStack gap="3">
          <Text testID="solo-press-count">Solo: {counts.solo}</Text>
          <Text testID="solo-press-in-count">Solo in: {counts.soloIn}</Text>
          <Text testID="solo-press-out-count">Solo out: {counts.soloOut}</Text>
        </XStack>
        <Pressable
          testID="rn-pressable-parent"
          style={{ padding: 20, backgroundColor: '#ddd' }}
          onPress={() => hit('parent')}
        >
          <Text testID="parent-label" color="black">
            React Native parent target
          </Text>
          <Button
            testID="thestralui-button-child"
            onPressIn={() => hit('childIn')}
            onPressOut={() => hit('childOut')}
            onPress={() => hit('child')}
          >
            Nested target
          </Button>
        </Pressable>
        <XStack gap="3">
          <Text testID="parent-press-count">Parent: {counts.parent}</Text>
          <Text testID="child-press-count">Child: {counts.child}</Text>
          <Text testID="child-press-in-count">Child in: {counts.childIn}</Text>
          <Text testID="child-press-out-count">Child out: {counts.childOut}</Text>
        </XStack>
        <Text testID="last-pressed">Last pressed: {last}</Text>
        <Button
          testID="nested-press-reset"
          onPress={() => {
            setCounts(initial)
            setLast('none')
          }}
        >
          Reset counts
        </Button>
        <Button
          testID="outer-thestralui-button"
          aria-labelledby="nested-press-label"
          size="lg"
          onPress={() => setNested((prior) => ({ ...prior, outer: prior.outer + 1 }))}
        >
          <YStack id="nested-press-label" items="center">
            <Text>Library parent target</Text>
            <Button
              testID="inner-thestralui-button"
              onPress={() => setNested((prior) => ({ ...prior, inner: prior.inner + 1 }))}
            >
              Child target
            </Button>
          </YStack>
        </Button>
        <XStack gap="3">
          <Text testID="outer-press-count">Outer: {nested.outer}</Text>
          <Text testID="inner-press-count">Inner: {nested.inner}</Text>
        </XStack>
      </YStack>
    </ScrollView>
  )
}

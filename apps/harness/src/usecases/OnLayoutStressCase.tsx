import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { ScrollView, Text, View, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

const grays = [
  'gray-100',
  'gray-200',
  'gray-300',
  'gray-400',
  'gray-500',
  'gray-600',
] as const
const tiles = ['red-500', 'green-500', 'blue-500', 'purple-500', 'orange-500'] as const
const siblings = ['red-400', 'green-400', 'blue-400'] as const
const initial = { width: 1, grid: 1, expanded: false, container: 600 }
const empty = { total: 0, duration: 0, peak: 0, batch: 0, elapsed: 0 }

function Branch({
  index,
  depth,
  measure,
}: {
  index: number
  depth: number
  measure: () => void
}) {
  if (!depth)
    return (
      <View
        testID={`deep-deep-${index}`}
        onLayout={measure}
        width={20 + 10 * (index % 5)}
        height={15}
        bg="blue-200"
      />
    )
  return (
    <View
      testID={`deep-wrapper-deep-${index}-${depth}`}
      padding={2}
      bg={grays[depth]}
      onLayout={measure}
    >
      <Branch index={index} depth={depth - 1} measure={measure} />
    </View>
  )
}
const Matrix = memo(function Matrix({
  size,
  measure,
}: {
  size: typeof initial
  measure: () => void
}) {
  return (
    <ScrollView flex={1}>
      <YStack testID="stress-container" width={size.container} gap="3">
        <YStack testID="section-deep">
          <Text>Nested layout</Text>
          <XStack gap="1" flexWrap="wrap">
            {Array.from({ length: 10 }, (_, i) => (
              <Branch key={i} index={i} depth={5} measure={measure} />
            ))}
          </XStack>
        </YStack>
        <YStack testID="section-grid">
          <Text>Grid layout</Text>
          <XStack flexWrap="wrap">
            {Array.from({ length: 40 }, (_, i) => {
              const side = (30 + 15 * (i % 4)) * size.grid
              return (
                <View
                  testID={`grid-${i}`}
                  key={i}
                  width={side}
                  height={side * 0.6}
                  margin={2}
                  bg={tiles[i % 5]}
                  onLayout={measure}
                />
              )
            })}
          </XStack>
        </YStack>
        <YStack testID="section-list">
          <Text>List layout</Text>
          <YStack>
            {Array.from({ length: 20 }, (_, i) => (
              <View
                key={i}
                testID={`list-${i}`}
                onLayout={measure}
                width="100%"
                height={size.expanded ? 60 : 30}
                bg={i % 2 ? 'background-hover' : 'background'}
                borderBottomWidth={1}
                borderBottomColor="border-color"
                padding="2"
              >
                <Text fontSize={12}>Row {i}</Text>
              </View>
            ))}
          </YStack>
        </YStack>
        <YStack testID="section-siblings">
          <Text>Sibling layout</Text>
          <YStack gap="2">
            {Array.from({ length: 5 }, (_, group) => (
              <XStack testID={`sibling-group-${group}`} key={group} flexWrap="wrap">
                {Array.from({ length: 10 }, (_, i) => (
                  <View
                    key={i}
                    testID={`sibling-${group}-${i}`}
                    onLayout={measure}
                    width={25 * size.width}
                    height={20}
                    margin={1}
                    bg={siblings[i % 3]}
                  />
                ))}
              </XStack>
            ))}
          </YStack>
        </YStack>
      </YStack>
    </ScrollView>
  )
})

export function OnLayoutStressCase() {
  const [size, setSize] = useState(initial)
  const [stats, setStats] = useState(empty)
  const pending = useRef({
    count: 0,
    start: 0,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  })
  const measure = useCallback(() => {
    const batch = pending.current
    if (!batch.count) batch.start = performance.now()
    batch.count++
    clearTimeout(batch.timer)
    batch.timer = setTimeout(() => {
      const elapsed = performance.now() - batch.start
      const count = batch.count
      batch.count = 0
      setStats((previous) => ({
        total: previous.total + count,
        duration: previous.duration + elapsed,
        peak: Math.max(previous.peak, elapsed),
        batch: count,
        elapsed,
      }))
    }, 100)
  }, [])
  useEffect(() => {
    const batch = pending.current
    return () => clearTimeout(batch.timer)
  }, [])
  return (
    <YStack padding="2" flex={1}>
      <XStack gap="2" flexWrap="wrap" padding="2">
        <Button
          testID="btn-resize-width"
          size="sm"
          onPress={() => setSize((p) => ({ ...p, width: p.width === 1 ? 1.5 : 1 }))}
        >
          Resize siblings
        </Button>
        <Button
          testID="btn-toggle-expand"
          size="sm"
          onPress={() => setSize((p) => ({ ...p, expanded: !p.expanded }))}
        >
          Resize rows
        </Button>
        <Button
          testID="btn-resize-grid"
          size="sm"
          onPress={() => setSize((p) => ({ ...p, grid: p.grid === 1 ? 1.3 : 1 }))}
        >
          Resize grid
        </Button>
        <Button
          testID="btn-resize-container"
          size="sm"
          onPress={() =>
            setSize((p) => ({ ...p, container: p.container === 600 ? 400 : 600 }))
          }
        >
          Resize container
        </Button>
        <Button testID="btn-reset-stats" size="sm" onPress={() => setStats(empty)}>
          Reset readings
        </Button>
      </XStack>
      <XStack flexWrap="wrap" gap="3" padding="2">
        <Text testID="stat-total">total: {stats.total}</Text>
        <Text testID="stat-avg">
          avg: {stats.total ? Math.round((100 * stats.duration) / stats.total) / 100 : 0}
          ms
        </Text>
        <Text testID="stat-max">max: {Math.round(stats.peak)}ms</Text>
        <Text testID="stat-last-batch">lastBatch: {stats.batch}</Text>
        <Text testID="stat-last-time">lastTime: {Math.round(stats.elapsed)}ms</Text>
      </XStack>
      <Matrix size={size} measure={measure} />
    </YStack>
  )
}

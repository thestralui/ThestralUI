import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Pressable,
  View as NativeView,
  Text as NativeText,
  StyleSheet,
} from '../components/fixtureHosts'
import { Text, View, YStack, isWeb, styled, useTheme } from 'thestralui'

const rows = Array.from({ length: 500 }, (_, n) => n)
const cell = {
  width: 16,
  height: 16,
  margin: 1,
  borderRadius: 2,
  backgroundColor: 'red',
} as const
const native = StyleSheet.create({
  cell,
  grid: { flexDirection: 'row', flexWrap: 'wrap', maxWidth: 300 },
})
const StyledCell = styled(View, cell)
function Inline() {
  return <View width={16} height={16} margin={1} borderRadius={2} bg="red" />
}
function Memoized() {
  return useMemo(
    () => <View width={16} height={16} margin={1} borderRadius={2} bg="red" />,
    []
  )
}
function Registered() {
  return <NativeView style={native.cell} />
}
const cases = [
  { id: 'thestralui-inline', short: 'inline', name: 'Inline props', Cell: Inline },
  {
    id: 'thestralui-styled',
    short: 'styled',
    name: 'Styled component',
    Cell: StyledCell,
  },
  { id: 'rn-stylesheet', short: 'rn', name: 'Registered native style', Cell: Registered },
  { id: 'thestralui-memoized', short: 'memo', name: 'Memoized element', Cell: Memoized },
] as const
type Timing = { mount: number; median: number }
const warmups = 2,
  measured = 7

function TimedGrid({
  index,
  complete,
}: {
  index: number
  complete: (timing: Timing) => void
}) {
  const [pass, advance] = useState(-1)
  const start = useRef(0)
  const durations = useRef<number[]>([])
  useLayoutEffect(() => {
    if (pass >= 0) durations.current.push(performance.now() - start.current)
    if (pass === warmups + measured) {
      const sorted = durations.current.slice(1 + warmups).sort((a, b) => a - b)
      complete({
        mount: durations.current[0],
        median: sorted[Math.floor(sorted.length / 2)],
      })
      return
    }
    const id = requestAnimationFrame(() => {
      start.current = performance.now()
      advance(pass + 1)
    })
    return () => cancelAnimationFrame(id)
  }, [complete, pass])
  if (pass < 0) return null
  const Cell = cases[index].Cell
  return (
    <NativeView style={native.grid}>
      {rows.map((n) => (
        <Cell key={n} />
      ))}
    </NativeView>
  )
}

export function StyleStabilityBench() {
  const theme = useTheme()
  const [active, setActive] = useState<number>()
  const [timings, save] = useState<Timing[]>([])
  const complete = useCallback((sample: Timing) => {
    save((prev) => [...prev, sample])
    setActive((i) => (i !== undefined && i + 1 < cases.length ? i + 1 : undefined))
  }, [])
  const reference = timings[2]?.median
  const summary = cases
    .map(({ short }, i) => short + ':' + (timings[i]?.median.toFixed(2) ?? 'pending'))
    .join(',')
  return (
    <YStack testID="style-stability-root" gap="3" padding="4">
      <Text fontWeight="bold">Style stability · 500 nodes · 7 measured renders</Text>
      <Pressable
        accessibilityRole="button"
        disabled={active !== undefined}
        testID="bench-run-all"
        onPress={() => {
          save([])
          setActive(0)
        }}
      >
        <NativeText style={isWeb ? { color: theme.color.val } : undefined}>
          {active === undefined ? 'Run All' : 'Measuring ' + cases[active].name}
        </NativeText>
      </Pressable>
      {active !== undefined && (
        <TimedGrid key={active} index={active} complete={complete} />
      )}
      {cases.map(({ id, name }, i) => {
        const sample = timings[i]
        const mount = sample?.mount.toFixed(2) ?? 'pending',
          median = sample?.median.toFixed(2) ?? 'pending'
        const change =
          sample && reference && ((sample.median / reference - 1) * 100).toFixed(1)
        return (
          <YStack key={id} gap="1">
            <Text>{name}</Text>
            <Text testID={'bench-' + id + '-mount'} accessibilityLabel={'mount:' + mount}>
              Mount: {mount}
            </Text>
            <Text
              testID={'bench-' + id + '-rerender'}
              accessibilityLabel={'rerender:' + median}
            >
              Re-render median: {median}
            </Text>
            {i !== 2 && change !== undefined && (
              <Text
                testID={'bench-' + id + '-vs-rn'}
                accessibilityLabel={'vs-rn:' + change}
              >
                Difference from native: {change}%
              </Text>
            )}
          </YStack>
        )
      })}
      {timings.length === cases.length && (
        <YStack testID="bench-summary">
          <Text testID="bench-summary-text" accessibilityLabel={summary}>
            {summary}
          </Text>
        </YStack>
      )}
    </YStack>
  )
}

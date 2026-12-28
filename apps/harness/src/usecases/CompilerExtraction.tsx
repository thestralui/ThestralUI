import { useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Text, Theme, XStack, YStack, useTheme, useThemeName } from 'thestralui'
import { Button } from '../components/Button'
import { Pressable, Text as NativeText } from '../components/fixtureHosts'

const hues = ['red', 'blue', 'green'] as const
function Samples({ hue }: { hue: (typeof hues)[number] }) {
  return (
    <>
      <XStack gap="2">
        <YStack
          testID="compiler-simple-box"
          height={44}
          width={44}
          borderRadius={8}
          padding="4"
          backgroundColor="background"
        />
        <YStack
          disableOptimization
          testID="compiler-simple-box-noopt"
          height={44}
          width={44}
          borderRadius={8}
          padding="4"
          backgroundColor="background"
        />
      </XStack>
      <XStack gap="2">
        <YStack
          testID="compiler-advanced-box"
          height={44}
          width={44}
          borderRadius={8}
          padding="4"
          borderColor="color-8"
          borderWidth={2}
          backgroundColor="color-4"
        >
          <Text color="color-11" fontSize="3" testID="compiler-advanced-text">
            A
          </Text>
        </YStack>
        <YStack
          disableOptimization
          testID="compiler-advanced-box-noopt"
          height={44}
          width={44}
          borderRadius={8}
          padding="4"
          borderColor="color-8"
          borderWidth={2}
          backgroundColor="color-4"
        >
          <Text
            disableOptimization
            color="color-11"
            fontSize="3"
            testID="compiler-advanced-text-noopt"
          >
            A
          </Text>
        </YStack>
      </XStack>
      <Text testID="compiler-subtheme-label">Sub-theme {hue}</Text>
      <XStack gap="2">
        <Theme name={hue}>
          <YStack
            testID="compiler-subtheme-box"
            height={44}
            width={44}
            borderRadius={8}
            padding="4"
            backgroundColor="color-4"
          >
            <Text testID="compiler-subtheme-text" fontSize="2" color="color-11">
              {hue}
            </Text>
          </YStack>
        </Theme>
        <Theme name={hue}>
          <YStack
            disableOptimization
            testID="compiler-subtheme-box-noopt"
            height={44}
            width={44}
            borderRadius={8}
            padding="4"
            backgroundColor="color-4"
          >
            <Text
              disableOptimization
              testID="compiler-subtheme-text-noopt"
              fontSize="2"
              color="color-11"
            >
              {hue}
            </Text>
          </YStack>
        </Theme>
      </XStack>
    </>
  )
}

function Tile() {
  return (
    <YStack
      borderWidth={1}
      borderRadius={2}
      height={16}
      width={16}
      backgroundColor="color-4"
      borderColor="color-8"
    />
  )
}
function RuntimeTile() {
  return (
    <YStack
      disableOptimization
      borderWidth={1}
      borderRadius={2}
      height={16}
      width={16}
      backgroundColor="color-4"
      borderColor="color-8"
    />
  )
}
function Row({ index }: { index: number }) {
  return (
    <XStack alignItems="center" gap={2}>
      <YStack
        borderWidth={1}
        borderRadius={2}
        height={16}
        width={16}
        backgroundColor="color-4"
        borderColor="color-8"
      />
      <Text fontSize="2" color="color-11">
        Row {index}
      </Text>
    </XStack>
  )
}
function RuntimeRow({ index }: { index: number }) {
  return (
    <XStack disableOptimization alignItems="center" gap={2}>
      <YStack
        disableOptimization
        borderWidth={1}
        borderRadius={2}
        height={16}
        width={16}
        backgroundColor="color-4"
        borderColor="color-8"
      />
      <Text disableOptimization fontSize="2" color="color-11">
        Row {index}
      </Text>
    </XStack>
  )
}

const scenarios = ['simple', 'nested'] as const
const modes = ['opt', 'noopt'] as const
type Scenario = (typeof scenarios)[number]
type Mode = (typeof modes)[number]
type Run = { scenario: Scenario; mode: Mode }
type Sample = Run & { elapsed: number }
const tileIndices = Array.from({ length: 200 }, (_, i) => i)
const rowIndices = Array.from({ length: 60 }, (_, i) => i)

function TimedMount({ scenario, mode, finish }: Run & { finish: (ms: number) => void }) {
  const [start] = useState(() => performance.now())
  const recorded = useRef(false)
  useLayoutEffect(() => {
    if (recorded.current) return
    recorded.current = true
    finish(performance.now() - start)
  }, [finish, start])
  if (scenario === 'nested') {
    const Item = mode === 'opt' ? Row : RuntimeRow
    return (
      <YStack testID="bench-views" gap={2}>
        {rowIndices.map((index) => (
          <Item index={index} key={index} />
        ))}
      </YStack>
    )
  }
  const Item = mode === 'opt' ? Tile : RuntimeTile
  return (
    <YStack testID="bench-views" flexWrap="wrap" flexDirection="row" gap={2}>
      {tileIndices.map((index) => (
        <Item key={index} />
      ))}
    </YStack>
  )
}

function summarize(history: Sample[], scenario: Scenario, mode: Mode) {
  const times = history
    .filter((run) => run.scenario === scenario && run.mode === mode)
    .map((run) => run.elapsed)
    .sort((a, b) => a - b)
  const count = times.length
  const median = count ? (times[(count - 1) >> 1]! + times[count >> 1]!) / 2 : null
  return { count, median }
}
function Results({ history, scenario }: { history: Sample[]; scenario: Scenario }) {
  const stats = {
    opt: summarize(history, scenario, 'opt'),
    noopt: summarize(history, scenario, 'noopt'),
  }
  const pairs = Math.min(stats.opt.count, stats.noopt.count)
  const { opt, noopt } = stats
  const gain =
    opt.median !== null && noopt.median !== null
      ? (100 * (noopt.median - opt.median)) / noopt.median
      : null
  return (
    <YStack gap="1">
      {modes.map((mode) => {
        const { count, median } = stats[mode]
        const id = `bench-${scenario}-${mode}`
        return (
          <YStack key={mode}>
            <Text
              testID={`${id}-result`}
              accessibilityLabel={`${scenario}:${mode}:${median?.toFixed(4) ?? 'pending'}`}
            >
              {scenario} {mode} median {median?.toFixed(2) ?? 'pending'} ms
            </Text>
            <Text testID={`${id}-count`} accessibilityLabel={`count:${count}`}>
              {count} samples
            </Text>
          </YStack>
        )
      })}
      <Text testID={`bench-${scenario}-count`} accessibilityLabel={`count:${pairs}`}>
        {pairs} pairs
      </Text>
      {gain !== null && (
        <Text
          testID={`bench-${scenario}-pct`}
          accessibilityLabel={`${scenario}:pct:${gain.toFixed(2)}`}
          color={gain > 0 ? 'green-600' : 'red-600'}
        >
          Median improvement {gain.toFixed(1)}%
        </Text>
      )}
    </YStack>
  )
}
function Benchmark() {
  const theme = useTheme()
  const [run, start] = useState<Run | null>(null)
  const [history, record] = useState<Sample[]>([])
  function finish(elapsed: number) {
    if (!run) return
    record((previous) => [...previous, { ...run, elapsed }])
    start(null)
  }
  return (
    <YStack gap="2">
      <XStack gap="2" flexWrap="wrap">
        {/* Consecutive samples can target the same launcher before the previous
            pressed frame has painted out. Keep its appearance stable across taps. */}
        {scenarios.flatMap((scenario) =>
          modes.map((mode) => (
            <Pressable
              testID={`bench-run-${scenario}-${mode}`}
              accessibilityRole="button"
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}
              key={scenario + mode}
              disabled={run !== null}
              onPress={() => start({ scenario, mode })}
            >
              <NativeText style={{ color: theme.color.val }}>
                {scenario} {mode}
              </NativeText>
            </Pressable>
          ))
        )}
        <Button
          testID="bench-reset"
          size="sm"
          onPress={() => {
            start(null)
            record([])
          }}
        >
          Reset samples
        </Button>
      </XStack>
      {run && <TimedMount {...run} finish={finish} />}
      {scenarios.map((scenario) => (
        <Results key={scenario} scenario={scenario} history={history} />
      ))}
    </YStack>
  )
}
function ActiveTheme() {
  const theme = useThemeName()
  return <Text testID="compiler-theme-name">Theme: {theme}</Text>
}
export function CompilerExtraction() {
  const [dark, toggle] = useReducer((on: boolean) => !on, false)
  const [index, cycle] = useReducer((i: number) => (i + 1) % hues.length, 0)
  const [measure, toggleBenchmark] = useReducer((on: boolean) => !on, false)
  const mode = dark ? 'dark' : 'light'
  return (
    <Theme name={mode}>
      <YStack flex={1} testID="compiler-extraction-root" p="4" gap="3" bg="background">
        <ActiveTheme />
        <Text testID="compiler-mode-label">Mode: {mode}</Text>
        <XStack gap="2" flexWrap="wrap">
          <Button size="sm" testID="compiler-toggle-mode" onPress={toggle}>
            Change mode
          </Button>
          <Button size="sm" testID="compiler-cycle-subtheme" onPress={cycle}>
            Next color
          </Button>
          <Button size="sm" testID="compiler-toggle-bench" onPress={toggleBenchmark}>
            {measure ? 'Hide samples' : 'Measure mounts'}
          </Button>
        </XStack>
        <Samples hue={hues[index]!} />
        {measure && <Benchmark />}
      </YStack>
    </Theme>
  )
}

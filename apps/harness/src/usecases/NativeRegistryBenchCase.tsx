import { setNativeStyleEngine } from 'thestralui/styling'
import {
  getStats,
  isAvailable,
  link,
  type ViewSlots,
} from '@thestralui/nitro-style-engine'
import {
  createElement,
  Profiler,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from 'react'
import { Pressable, Text, View } from 'react-native'
import { Theme, View as Box, styled, useTheme } from 'thestralui'
import { createRegistryProbe, waitFrames } from './registryProbe'
import { useRestoreNativeStyleEngine } from './useRestoreNativeStyleEngine'

const modes = [
  ['thestralui', 'runThestralUI'],
  ['fastpath', 'runFastpath'],
  ['compiled', 'runCompiled'],
  ['compiledFast', 'runCompiledFast'],
  ['native', 'runNative'],
  ['rn', 'runRN'],
  ['rnHost', 'runRNHost'],
] as const
type Mode = (typeof modes)[number][0]
type Color = 'red' | 'green'
const cells = Array.from({ length: 500 }, (_, i) => i)
const grid = { flexDirection: 'row', flexWrap: 'wrap' } as const
const geometry = { width: 10, height: 10, margin: 1, borderWidth: 1, borderRadius: 3 }
const styleFor = {
  red: { backgroundColor: '#ffe2e2', borderColor: '#c10007' },
  green: { backgroundColor: '#dcfce7', borderColor: '#008236' },
}
const RuntimeCell = styled(Box, {
  ...geometry,
  backgroundColor: 'background',
  borderColor: 'color',
})
const sides = ['Top', 'Right', 'Bottom', 'Left']
const corners = ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight']
const expand = (keys: string[], value: string | number) =>
  Object.fromEntries(keys.map((key) => [key, value]))
const stateStyle = (color: Color) => ({
  backgroundColor: styleFor[color].backgroundColor,
  ...expand(
    sides.map((s) => 'border' + s + 'Color'),
    styleFor[color].borderColor
  ),
})
const slots: ViewSlots = {
  base: {
    width: 10,
    height: 10,
    borderStyle: 'solid',
    ...expand(
      corners.map((c) => 'border' + c + 'Radius'),
      3
    ),
    ...expand(
      sides.map((s) => 'border' + s + 'Width'),
      1
    ),
    ...expand(
      sides.map((s) => 'margin' + s),
      1
    ),
  },
  state: { red: stateStyle('red'), green: stateStyle('green') },
}
const Host = (require('react-native') as { unstable_NativeView: typeof View })
  .unstable_NativeView
function attach(view: ComponentRef<typeof View> | null) {
  return view ? link(view, slots)?.unlink : undefined
}
function Readout() {
  const theme = useTheme()
  return <Text testID="themeReadout">{String(theme.background?.val)}</Text>
}
function ThemeGrid({
  mode,
  color,
  profile,
}: {
  mode: Mode
  color: Color
  profile: () => void
}) {
  const tiles = useMemo(
    () =>
      cells.map((key) => {
        const element =
          mode === 'compiled' || mode === 'compiledFast' ? (
            <Box
              width={10}
              height={10}
              borderRadius={3}
              borderWidth={1}
              margin={1}
              backgroundColor="background"
              borderColor="color"
              key={key}
            />
          ) : (
            createElement(RuntimeCell, { key })
          )
        return key ? (
          element
        ) : (
          <Profiler key={key} id="sq0" onRender={profile}>
            {element}
          </Profiler>
        )
      }),
    [mode, profile]
  )
  return (
    <Theme name={color}>
      <Readout />
      <View style={grid}>{tiles}</View>
    </Theme>
  )
}
function Tiles({
  mode,
  color,
  profile,
}: {
  mode: Mode
  color: Color
  profile: () => void
}) {
  if (mode === 'native')
    return (
      <View style={grid}>
        {cells.map((i) => (
          <View key={i} ref={attach} style={geometry} />
        ))}
      </View>
    )
  if (mode === 'rn' || mode === 'rnHost') {
    const Cell = mode === 'rnHost' ? Host : View
    return (
      <View style={grid}>
        {cells.map((i) => (
          <Cell key={i} style={[geometry, styleFor[color]]} />
        ))}
      </View>
    )
  }
  return <ThemeGrid mode={mode} color={color} profile={profile} />
}
function summary(series: number[]) {
  const sorted = series.length ? [...series].sort((a, b) => a - b) : [0]
  const rounded = (n: number) => Number(n.toFixed(2))
  return {
    median: rounded(sorted[Math.floor(sorted.length / 2)]),
    min: rounded(sorted[0]),
    max: rounded(sorted[sorted.length - 1]),
  }
}
const emptyReact = () => ({ commits: 0, ms: 0, at: 0, first: 0 })
async function capture(
  mode: Mode,
  color: Color,
  paint: (color: Color) => void,
  probe: ReturnType<typeof createRegistryProbe>,
  react: RefObject<ReturnType<typeof emptyReact>>
) {
  await waitFrames(10)
  react.current = emptyReact()
  const before = getStats()
  const samples = {
    sync: [] as number[],
    jsDone: [] as number[],
    frame: [] as number[],
    engineMs: [] as number[],
    engineAt: [] as number[],
    reactAt: [] as number[],
  }
  let baseline = { ...probe.calls }
  let next = color
  let missed = 0
  for (let i = 0; i < 25; i++) {
    if (i === 5) baseline = { ...probe.calls }
    await waitFrames()
    next = next === 'red' ? 'green' : 'red'
    const start = performance.now()
    const engineStart = probe.timing.ms
    if (mode === 'native') probe.engine.setStateName(next)
    else paint(next)
    const dispatch = performance.now() - start
    await waitFrames(2)
    if (i < 5) continue
    samples.sync.push(dispatch)
    samples.frame.push(performance.now() - start)
    samples.engineMs.push(probe.timing.ms - engineStart)
    if (probe.timing.lastAt > start) samples.engineAt.push(probe.timing.lastAt - start)
    if (react.current.at > start) samples.reactAt.push(react.current.at - start)
    const done = Math.max(react.current.at, probe.timing.lastAt)
    if (mode === 'native') samples.jsDone.push(dispatch)
    else if (done > start) samples.jsDone.push(done - start)
    else missed++
  }
  const after = getStats()
  const result = {
    scenario: mode,
    sync: summary(samples.sync),
    jsDone: summary(samples.jsDone),
    frame: summary(samples.frame),
    engineMs: summary(samples.engineMs),
    engineAt: summary(samples.engineAt),
    reactAt: summary(samples.reactAt),
    jsDoneMissed: missed,
    reactCommits: react.current.commits,
    reactRenderMs: Number(react.current.ms.toFixed(1)),
    sq0Commits: react.current.first,
    profiled: mode === 'native' || react.current.commits > 0,
    engineCommits: after.commitCount - before.commitCount,
    engineMisses: after.missCount - before.missCount,
    linkedViews: before.viewCount,
    ...Object.fromEntries(
      (
        [
          'applyCalls',
          'applyEntries',
          'tableCalls',
          'tableEntries',
          'stateNameCalls',
        ] as const
      ).map((k) => [k, probe.calls[k] - baseline[k]])
    ),
  }
  const report = JSON.stringify(result)
  console.info('[bench] ' + report)
  return report
}

export function NativeRegistryBenchCase() {
  useRestoreNativeStyleEngine()
  const [probe] = useState(createRegistryProbe)
  const [run, setRun] = useState<{ mode: Mode; id: number }>()
  const [busy, setBusy] = useState(false)
  const [color, paint] = useState<Color>('red')
  const [results, publish] = useState<Partial<Record<Mode, string>>>({})
  const react = useRef(emptyReact())
  const first = useCallback(() => {
    react.current.first++
  }, [])
  async function measure(mode: Mode) {
    setBusy(true)
    setNativeStyleEngine(
      ['native', 'fastpath', 'compiledFast'].includes(mode) ? probe.engine : null
    )
    setRun((r) => ({ mode, id: (r?.id ?? 0) + 1 }))
    const report = await capture(mode, color, paint, probe, react)
    publish((current) => ({ ...current, [mode]: report }))
    setBusy(false)
  }
  return (
    <View testID="benchRoot" style={{ flex: 1, padding: 16, gap: 8 }}>
      <Text>
        Registry {String(isAvailable())} · 500 views · 20 toggles after 5 warmups
      </Text>
      <View style={grid}>
        {modes.map(([mode, id]) => (
          <Pressable
            key={mode}
            testID={id}
            accessibilityRole="button"
            disabled={busy}
            onPress={() => measure(mode)}
            style={{ padding: 8 }}
          >
            <Text>{mode}</Text>
          </Pressable>
        ))}
      </View>
      {modes.map(
        ([mode]) =>
          results[mode] && (
            <Text key={mode} testID={'result-' + mode}>
              {results[mode]}
            </Text>
          )
      )}
      <Profiler
        id="bench"
        onRender={(_id, _phase, duration) => {
          react.current.commits++
          react.current.ms += duration
          react.current.at = performance.now()
        }}
      >
        {run && <Tiles key={run.id} mode={run.mode} color={color} profile={first} />}
      </Profiler>
    </View>
  )
}

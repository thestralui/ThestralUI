import {
  getConfig,
  setNativeStyleEngine,
  setNativeStyleEngineFlushListener,
  type NativeViewStateUpdate,
} from 'thestralui/styling'
import {
  getStats,
  getViewState,
  isAvailable,
  processStyleColors,
} from '@thestralui/nitro-style-engine'
import { Profiler, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Dimensions,
  DynamicColorIOS,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { Theme, View as Box, styled } from 'thestralui'
import { nativeEngine, waitFrames } from './registryProbe'
import { useRestoreNativeStyleEngine } from './useRestoreNativeStyleEngine'

const colors = ['red', 'green'] as const
type Color = (typeof colors)[number]
const count = 6
const Swatch = styled(Box, {
  width: 56,
  height: 56,
  backgroundColor: 'background',
  borderColor: 'color',
  borderRadius: '4',
  opacity: 0.9,
  shadowOpacity: 0.5,
  shadowColor: 'shadow-color',
  shadowRadius: 4,
  margin: '2',
  padding: '2',
  borderWidth: '2 sm:6',
  paddingBottom: 'sm:30',
  minHeight: 'sm:70',
})
type Check = { name: string; pass: boolean; detail: string }
function expectedGreen() {
  const { light_green, dark_green } = getConfig().themes
  const light = light_green?.background?.val
  if (light == null) return undefined
  const backgroundColor =
    Platform.OS === 'ios'
      ? DynamicColorIOS({ light, dark: dark_green?.background?.val ?? light })
      : light
  return processStyleColors({ backgroundColor }).backgroundColor
}
function flipDimensions() {
  const rotate = (kind: 'window' | 'screen') => {
    const size = Dimensions.get(kind)
    return { ...size, height: size.width, width: size.height }
  }
  const sizes = { screen: rotate('screen'), window: rotate('window') }
  console.info(`[mediaflip] ${sizes.window.width}x${sizes.window.height}`)
  ;(Dimensions as typeof Dimensions & { set: (next: typeof sizes) => void }).set(sizes)
}
export function NativeRegistryParityCase() {
  useRestoreNativeStyleEngine()
  const [color, paint] = useState<Color>('red')
  const [margin, resize] = useState(8)
  const [installed, setInstalled] = useState(false)
  const [running, setRunning] = useState(false)
  const [checks, showChecks] = useState<Check[]>([])
  const [media, showMedia] = useState('Rotate to record responsive style updates')
  const queue = useRef<NativeViewStateUpdate[]>([])
  const renders = useRef(0)
  const countRender = useCallback(() => {
    renders.current++
  }, [])
  const grid = useMemo(
    () => (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Profiler id="first-follower" onRender={countRender}>
          <Swatch margin={margin} />
        </Profiler>
        {Array.from({ length: count - 1 }, (_, i) => (
          <Swatch key={i} margin={margin} />
        ))}
        <Theme name="blue">
          <Swatch margin={margin} testID="pinned" />
        </Theme>
      </View>
    ),
    [margin, countRender]
  )
  useEffect(() => {
    setNativeStyleEngine(nativeEngine)
    const frame = requestAnimationFrame(() => setInstalled(true))
    setNativeStyleEngineFlushListener((entries) => {
      queue.current.push(...entries)
      const cold = entries.flatMap((entry) => (entry.props ? [entry.props] : []))
      const resets = cold.flatMap((props) =>
        Object.keys(props).filter((key) => props[key] === null)
      )
      const detail = `${entries.length} entries, ${cold.length} cold, ${cold.filter((p) => p.paddingBottom != null).length} with paddingBottom, ${resets.length} null properties (${[...new Set(resets)].join(',')})`
      showMedia(detail)
      console.info('[mediaflush] ' + detail)
    })
    return () => {
      cancelAnimationFrame(frame)
      setNativeStyleEngineFlushListener(null)
    }
  }, [])
  async function run() {
    setRunning(true)
    const result: Check[] = []
    const check = (name: string, pass: boolean, detail: unknown) =>
      result.push({ name, pass, detail: JSON.stringify(detail) ?? '' })
    async function change(next: Color) {
      queue.current = []
      paint(next)
      await waitFrames(2)
      return queue.current.slice()
    }
    await waitFrames(2)
    check('views linked', getStats().viewCount >= count + 1, getStats().viewCount)
    renders.current = 0
    const green = await change('green')
    const props = green[0]?.props
    const cold = (entries: NativeViewStateUpdate[]) =>
      entries.length === count && entries.every((e) => !!e.props)
    check('cold toggle pushes all followers', cold(green), green.length)
    check(
      'pinned inner theme untouched',
      green.every((e) => e.state === 'light_green'),
      green.map((e) => e.state)
    )
    const desired = expectedGreen()
    check(
      'pushed bg matches theme value',
      desired !== undefined &&
        JSON.stringify(desired) === JSON.stringify(props?.backgroundColor),
      { desired, actual: props?.backgroundColor }
    )
    const keys = Object.keys(props ?? {})
    check(
      'pushed style covers all prop kinds',
      [
        'backgroundColor',
        'borderTopColor',
        'shadowColor',
        'shadowOpacity',
        'opacity',
        'borderTopWidth',
        'borderTopLeftRadius',
      ].every((key) => keys.includes(key)) &&
        keys.some((key) => key.startsWith('padding')),
      keys
    )
    check('zero square re-renders on toggle', renders.current === 0, renders.current)
    const red = await change('red')
    const misses = getStats().missCount
    const warm = await change('green')
    check(
      'warm toggle sends bare entries',
      cold(red) && warm.length === count && warm.every((e) => e.props === undefined),
      warm.length
    )
    check(
      'zero engine misses',
      getStats().missCount === misses,
      getStats().missCount - misses
    )
    const snapshot = warm[0] ? getViewState(warm[0].id) : null
    check(
      'getViewState: active + both tables + no sticky props',
      snapshot?.activeState === 'light_green' &&
        !!snapshot.states?.light_red &&
        !!snapshot.states?.light_green &&
        snapshot.nativeProps === null,
      snapshot?.activeState
    )
    resize((m) => (m === 8 ? 9 : 8))
    await waitFrames(2)
    const invalidated = await change('red')
    check(
      're-render resets warm cache (cold again)',
      cold(invalidated),
      invalidated.length
    )
    console.info(
      '[parity] ' + JSON.stringify({ pass: result.every((c) => c.pass), results: result })
    )
    showChecks(result)
    setRunning(false)
  }
  const state = checks.length ? (checks.every((c) => c.pass) ? 'PASS' : 'FAIL') : 'IDLE'
  return (
    <ScrollView style={{ flex: 1, padding: 16, paddingTop: 70 }} testID="parityRoot">
      <Text>Native registry {isAvailable() ? 'available' : 'unavailable'}</Text>
      <Pressable
        accessibilityRole="button"
        testID="runParity"
        disabled={!installed || !isAvailable() || running}
        onPress={run}
      >
        <Text>{running ? 'Checking colors' : 'Run parity'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" testID="flipMedia" onPress={flipDimensions}>
        <Text>Swap viewport dimensions</Text>
      </Pressable>
      <Text testID="parityResult" accessibilityLabel={'PARITY ' + state}>
        {state === 'PASS'
          ? 'ALL PASS'
          : state === 'FAIL'
            ? 'FAILURES PRESENT'
            : 'not run yet'}
      </Text>
      {checks.map((c) => (
        <Text key={c.name}>
          {c.pass ? 'PASS' : 'FAIL'} {c.name} {c.detail}
        </Text>
      ))}
      <Text testID="mediaLog">{media}</Text>
      {installed && <Theme name={color}>{grid}</Theme>}
    </ScrollView>
  )
}

import {
  setNativeStyleEngine,
  setNativeStyleEngineFlushListener,
} from 'thestralui/styling'
import { getStats } from '@thestralui/nitro-style-engine'
import {
  Profiler,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ProfilerOnRenderCallback,
} from 'react'
import { Animated, Pressable, Text, View } from 'react-native'
import { Theme, View as Box, styled } from 'thestralui'
import { nativeEngine } from './registryProbe'
import { useRestoreNativeStyleEngine } from './useRestoreNativeStyleEngine'

const Pixel = styled(Box, {
  width: 10,
  height: 10,
  margin: 1,
  borderWidth: 1,
  borderRadius: 3,
  borderColor: 'color',
  backgroundColor: 'background',
})
const tiles = Array.from({ length: 400 }, (_, i) => i)
const Grid = memo(function Grid({
  today,
  report,
}: {
  today: boolean
  report: ProfilerOnRenderCallback
}) {
  return (
    <Profiler id={today ? 'today' : 'fast'} onRender={report}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {tiles.map((i) => (
          <Pixel key={i} disableNativeStyle={today} />
        ))}
      </View>
    </Profiler>
  )
})
const initial = () => ({
  toggles: 0,
  leftMs: null as number | null,
  rightMs: null as number | null,
  leftCommits: 0,
  rightCommits: 0,
  flushes: 0,
})
export function NativeRegistryShowdownCase() {
  useRestoreNativeStyleEngine()
  const [installed, enable] = useState(false)
  const [running, run] = useState(false)
  const [green, paint] = useState(false)
  const [progress] = useState(() => new Animated.Value(0))
  const state = useRef(initial())
  const [metrics, display] = useState(initial)
  const active = useRef(false)
  const publish = useCallback(() => display({ ...state.current }), [])
  const report = useCallback<ProfilerOnRenderCallback>(
    (id, _phase, ms) => {
      if (!active.current || !state.current.toggles) return
      if (id === 'today') {
        state.current.leftMs = ms
        state.current.leftCommits++
      } else {
        state.current.rightMs = ms
        state.current.rightCommits++
      }
      publish()
    },
    [publish]
  )
  useEffect(() => {
    setNativeStyleEngine(nativeEngine)
    const mounted = requestAnimationFrame(() => enable(true))
    setNativeStyleEngineFlushListener(() => {
      if (active.current && state.current.toggles) {
        state.current.flushes++
        publish()
      }
    })
    return () => {
      active.current = false
      cancelAnimationFrame(mounted)
      setNativeStyleEngineFlushListener(null)
    }
  }, [publish])
  useEffect(() => {
    if (!running) return
    const start = performance.now()
    let frame = 0
    const animate = () => {
      const fraction = ((performance.now() - start) % 2000) / 1000
      progress.setValue(300 * (fraction < 1 ? fraction : 2 - fraction))
      frame = requestAnimationFrame(animate)
    }
    const flip = () => {
      state.current.toggles++
      paint((c) => !c)
      publish()
    }
    flip()
    frame = requestAnimationFrame(animate)
    const interval = setInterval(flip, 400)
    const expiry = setTimeout(() => {
      active.current = false
      run(false)
      console.info(
        '[showdown] end hud=' +
          JSON.stringify(state.current) +
          ' stats=' +
          JSON.stringify(getStats())
      )
    }, 15_000)
    return () => {
      cancelAnimationFrame(frame)
      clearInterval(interval)
      clearTimeout(expiry)
      progress.setValue(0)
    }
  }, [running, progress, publish])
  return (
    <View style={{ flex: 1, padding: 16, gap: 8 }} testID="showdownRoot">
      <Text>400 themed views per panel</Text>
      <Pressable
        testID="startShowdown"
        accessibilityLabel="Start showdown"
        accessibilityRole="button"
        disabled={!installed || running}
        onPress={() => {
          state.current = initial()
          active.current = true
          run(true)
          console.info('[showdown] start')
        }}
      >
        <Text>
          {running
            ? `Running · ${metrics.toggles} toggles`
            : 'Start 15 second comparison'}
        </Text>
      </Pressable>
      <Text>JS frame timing · theme {green ? 'green' : 'red'}</Text>
      <View style={{ width: 314, height: 14, backgroundColor: '#ddd' }}>
        <Animated.View
          style={{
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: '#2563eb',
            transform: [{ translateX: progress }],
          }}
        />
      </View>
      {installed && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[true, false].map((today) => (
            <View style={{ flex: 1 }} key={String(today)}>
              <Text>{today ? 'React theme updates' : 'Native style engine'}</Text>
              <Text>
                {(today ? metrics.leftMs : metrics.rightMs)?.toFixed(1) ??
                  (metrics.toggles && !today ? '0.0' : '--')}{' '}
                ms per render
              </Text>
              <Text>
                {today ? metrics.leftCommits : metrics.rightCommits} commits
                {today ? '' : ` · ${metrics.flushes} flushes`}
              </Text>
              <Theme name={green ? 'green' : 'red'}>
                <Grid today={today} report={report} />
              </Theme>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

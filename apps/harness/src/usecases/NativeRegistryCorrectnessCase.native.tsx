import { setNativeStyleEngine } from 'thestralui/styling'
import { getStats } from '@thestralui/nitro-style-engine'
import { memo, useEffect, useRef, useState } from 'react'
import {
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native'
import { Theme } from 'thestralui'
import { createRegistryProbe, waitFrames } from './registryProbe'
import { useRestoreNativeStyleEngine } from './useRestoreNativeStyleEngine'
declare namespace __ThestralUINativeStyle1474 {
  export let _: Record<string, string | number> | undefined
}
function __ThestralUINativeStyle1474() {
  return (
    __ThestralUINativeStyle1474._ ??
    (__ThestralUINativeStyle1474._ = {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      borderStyle: 'solid',
      borderWidth: 2,
      borderRadius: 9,
      width: 56,
      height: 56,
    })
  )
}
__ThestralUINativeStyle1474()
const __ThestralUINativeMapping1474 = {
  backgroundColor: 'background',
  borderTopColor: 'color',
  borderRightColor: 'color',
  borderBottomColor: 'color',
  borderLeftColor: 'color',
}
const __ThestralUINativeHostView = require('react-native').unstable_NativeView
const __ThestralUINativeFastView1474 = require('thestralui/compiled')._withNativeStyle(
  __ThestralUINativeHostView,
  __ThestralUINativeStyle1474._ ?? __ThestralUINativeStyle1474(),
  __ThestralUINativeMapping1474,
  'view'
)

const choices = [
  ['nested-fallback', 'nested', 'fallback'],
  ['nested-fast', 'nested', 'fast'],
  ['list', 'list', 'fast'],
  ['churn', 'churn', 'fast'],
  ['large-fallback', 'large', 'fallback'],
  ['large-fast', 'large', 'fast'],
] as const
type Choice = (typeof choices)[number]
const grid = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const
const list = Array.from({ length: 80 }, (_, i) => i)
const gallery = Array.from({ length: 320 }, (_, i) => i)
const testId = (suffix: string) => 'native-fast-' + suffix

function Action({
  id,
  run,
  disabled = false,
}: {
  id: string
  run: () => void
  disabled?: boolean
}) {
  return (
    <Pressable
      accessibilityRole="button"
      testID={testId(id)}
      disabled={disabled}
      onPress={run}
      style={{ padding: 8, backgroundColor: '#ddd' }}
    >
      <Text>{id.replaceAll('-', ' ')}</Text>
    </Pressable>
  )
}
const Swatch = memo(function Swatch({ id, label }: { id: string; label?: string }) {
  return __ThestralUINativeFastView1474.inline(
    <__ThestralUINativeFastView1474
      testID={testId(id)}
      accessible={label !== undefined}
      accessibilityLabel={label}
    />
  )
})
function row({ item }: ListRenderItemInfo<number>) {
  return (
    <View
      style={{
        height: 68,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
      }}
    >
      <Text>Row {item}</Text>
      <Swatch id={`list-row-${item}`} />
    </View>
  )
}

function RegistryRun({ choice }: { choice: Choice }) {
  const [, scenario, mode] = choice
  const [probe] = useState(createRegistryProbe)
  const baseline = useRef<ReturnType<typeof getStats> | null>(null)
  const [ready, setReady] = useState(false)
  const [themeName, setTheme] = useState<'red' | 'green'>('red')
  const [sub, setSub] = useState<'blue' | 'green'>('blue')
  const [metrics, setMetrics] = useState('{}')
  const [label, setLabel] = useState('initial')
  const [visible, show] = useState(true)
  const [churn, setChurn] = useState('idle')
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    baseline.current = getStats()
    setNativeStyleEngine(mode === 'fast' ? probe.engine : null)
    const frame = requestAnimationFrame(() => setReady(true))
    return () => {
      mounted.current = false
      cancelAnimationFrame(frame)
    }
  }, [mode, probe])
  async function report() {
    await waitFrames(2)
    const before = baseline.current
    if (!before || !mounted.current) return
    const now = getStats()
    setMetrics(
      JSON.stringify({
        mode,
        scenario,
        themeName,
        ...probe.calls,
        views: now.viewCount - before.viewCount,
        commits: now.commitCount - before.commitCount,
        misses: now.missCount - before.missCount,
      })
    )
  }
  async function churnViews() {
    setChurn('running')
    for (let i = 0; i < 15 && mounted.current; i++) {
      show(false)
      await waitFrames()
      setTheme('green')
      await waitFrames()
      show(true)
      await waitFrames(2)
      setTheme('red')
      await waitFrames(2)
    }
    if (!mounted.current) return
    setTheme('green')
    await waitFrames(2)
    setChurn('done:15:green')
  }
  return (
    <>
      <View style={grid}>
        <Action
          id="toggle-theme"
          run={() => setTheme((t) => (t === 'green' ? 'red' : 'green'))}
        />
        <Action
          id="toggle-sub"
          run={() => setSub((t) => (t === 'blue' ? 'green' : 'blue'))}
        />
        <Action id="refresh-metrics" run={report} />
      </View>
      <Text testID={testId('state')}>
        {[scenario, mode, themeName, ready ? 'ready' : 'mounting'].join(':')}
      </Text>
      <Text testID={testId('sub-state')}>{sub}</Text>
      <Text testID={testId('metrics')}>{metrics}</Text>
      {ready && (
        <Theme name={themeName}>
          {scenario === 'nested' && (
            <View style={grid}>
              <Swatch id="outer" />
              <Theme name="level2">
                <Swatch id="nested-level2" />
              </Theme>
              <Theme name="blue">
                <Swatch id="pinned-blue" />
              </Theme>
              <Theme name={sub}>
                <Swatch id="sub" />
              </Theme>
            </View>
          )}
          {scenario === 'list' && (
            <FlatList
              testID={testId('list-view')}
              data={list}
              renderItem={row}
              keyExtractor={String}
              initialNumToRender={6}
              maxToRenderPerBatch={6}
              windowSize={3}
              updateCellsBatchingPeriod={10}
              removeClippedSubviews
              getItemLayout={(_, index) => ({ index, length: 68, offset: 68 * index })}
            />
          )}
          {scenario === 'large' && (
            <>
              <Action id="large-update-labels" run={() => setLabel('changed')} />
              <Theme name="blue">
                <Swatch id="large-pinned" />
              </Theme>
              <ScrollView testID={testId('large-view')} contentContainerStyle={grid}>
                {gallery.map((i) => (
                  <Swatch key={i} id={`large-${i}`} label={`large ${label} ${i}`} />
                ))}
              </ScrollView>
            </>
          )}
          {scenario === 'churn' && (
            <>
              <Action id="run-churn" run={churnViews} disabled={churn === 'running'} />
              <Text testID={testId('churn-status')}>{churn}</Text>
              {visible && <Swatch id="churn-swatch" />}
            </>
          )}
        </Theme>
      )}
    </>
  )
}

export function NativeRegistryCorrectnessCase() {
  useRestoreNativeStyleEngine()
  const [selection, select] = useState<{ choice: Choice; generation: number }>({
    choice: choices[0],
    generation: 0,
  })
  return (
    <View
      testID={testId('correctness-root')}
      style={{ flex: 1, paddingHorizontal: 12, paddingTop: 60, gap: 6 }}
    >
      <View style={grid}>
        {choices.map((choice) => (
          <Action
            key={choice[0]}
            id={choice[0]}
            run={() => select((s) => ({ choice, generation: s.generation + 1 }))}
          />
        ))}
      </View>
      <RegistryRun key={selection.generation} choice={selection.choice} />
    </View>
  )
}

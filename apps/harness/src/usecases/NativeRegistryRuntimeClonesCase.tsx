import { useLayoutEffect, useRef, useState, type ComponentRef } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import {
  applyViewStates,
  getViewState,
  link,
  processStyleColors,
  type LinkHandle,
} from '@thestralui/nitro-style-engine'

const replacements = { green: '#00ff00', red: '#ff0000', reset: null } as const
export function NativeRegistryRuntimeClonesCase() {
  const host = useRef<ComponentRef<typeof View>>(null)
  const handle = useRef<LinkHandle | null>(null)
  const [paint, setPaint] = useState({ height: 100, backgroundColor: '#ff0000' })
  const [revision, revise] = useState(0)
  const [retained, setRetained] = useState('not read')
  useLayoutEffect(() => {
    const linked = link(host.current, {}, '')
    handle.current = linked
    return () => {
      linked?.unlink()
      handle.current = null
    }
  }, [])

  function replace(state: keyof typeof replacements) {
    if (!handle.current) throw new Error('Native registry could not link the test view')
    const { id } = handle.current
    applyViewStates([
      {
        id,
        state,
        props: processStyleColors({
          backgroundColor: replacements[state],
          height: 100,
          flexDirection: 'column',
        }),
      },
    ])
    setRetained(JSON.stringify(getViewState(id)?.nativeProps))
  }

  return (
    <View style={{ flex: 1, paddingTop: 70, backgroundColor: '#ffffff' }}>
      {(['green', 'red', 'reset'] as const).map((state) => (
        <Pressable key={state} testID={`runtime-${state}`} onPress={() => replace(state)}>
          <Text>Apply native {state}</Text>
        </Pressable>
      ))}
      <Pressable testID="runtime-react" onPress={() => revise((n) => n + 1)}>
        <Text>Sibling revision {revision}</Text>
      </Pressable>
      <Pressable
        testID="runtime-style"
        onPress={() => setPaint({ height: 100, backgroundColor: '#0000ff' })}
      >
        <Text>Apply React blue</Text>
      </Pressable>
      <Text testID="runtime-native-props">{retained}</Text>
      <Text testID="runtime-style-value">{paint.backgroundColor}</Text>
      <View ref={host} collapsable={false} testID="runtime-ancestor" style={paint}>
        <ScrollView testID="runtime-scroll" horizontal>
          {Array.from({ length: 80 }, (_, index) => (
            <View key={index} style={{ width: 120 }}>
              <Text>{index}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  )
}

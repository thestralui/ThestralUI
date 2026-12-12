import { Profiler, useState } from 'react'
import { act } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import {
  a11y,
  expectCapsuleAfterResize,
  expectSolidSurfaces,
  hostChildren,
  layoutFrame,
  loadGlass,
  materialCases as materials,
  pressControl,
} from './glassNativeFixture'
// The native accessibility fixture must be installed before the public entry loads.
import { ThestralUIProvider, View, createThestralUI } from '@thestralui/core'
import { Glass } from '@thestralui/glass'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'

const full = {
  GlassView: 'GlassView',
  GlassContainer: 'GlassContainer',
  BlurView: 'BlurView',
}

test('the interactive effect receives the press and renders only its authored content', async () => {
  const down = vi.fn()
  const up = vi.fn()
  const activate = vi.fn()
  const { tree, find, style } = await loadGlass(
    full,
    'light',
    'regular',
    (Glass, View) => (
      <Glass
        width={120}
        height={44}
        rounded="full"
        backgroundColor="ink"
        borderWidth={2}
        borderBottomWidth={4}
        borderColor="color"
        outlineWidth={1}
        shadowRadius={3}
        tint="color/50"
        flexDirection="row"
        padding={4}
        opacity="1 press:0.3"
        scale="press:0.7"
        interactive
        role="button"
        onPressIn={down}
        onPressOut={up}
        onPress={activate}
      >
        <View testID="icon" />
        <View testID="label" />
      </Glass>
    )
  )
  try {
    const [effect] = find('GlassView')
    expect(effect.props.isInteractive).toBe(true)
    expect(hostChildren(effect).map((child) => child.props.testID)).toEqual([
      'icon',
      'label',
    ])
    expect(effect.props.tintColor).toBe('rgba(0,0,0,0.5)')
    expect(style(effect)).toMatchObject({
      width: 120,
      height: 44,
      borderTopLeftRadius: 22,
      overflow: 'visible',
      flexDirection: 'row',
      paddingTop: 4,
    })
    expect(
      Object.keys(style(effect)).filter((key) =>
        /^(background|outline|shadow|boxShadow|elevation|border.*(Width|Color|Style))/.test(
          key
        )
      )
    ).toEqual([])
    const before = style(effect)
    await act(async () => {
      expect(effect.props.onStartShouldSetResponder(pressEvent())).toBe(true)
      effect.props.onResponderGrant(pressEvent())
    })
    expect(down).toHaveBeenCalledOnce()
    expect(activate).not.toHaveBeenCalled()
    expect(style(effect)).toEqual(before)
    await act(async () => effect.props.onResponderTerminate(pressEvent()))
    expect(up).toHaveBeenCalledOnce()
    expect(activate).not.toHaveBeenCalled()
    await pressControl(effect)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('an empty interactive background cannot lift away from a sibling label', async () => {
  const { tree, find } = await loadGlass(full, 'light', 'regular', (Glass, View) => (
    <View>
      <Glass position="absolute" inset={0} interactive />
      <View testID="label" />
    </View>
  ))
  try {
    expect(find('GlassView')[0].props.isInteractive).toBe(false)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a Button owns the only press animation when its child Glass is ornamental', async () => {
  const activate = vi.fn()
  const { tree, find, style } = await loadGlass(
    full,
    'light',
    'regular',
    async (Glass, View) => {
      const { Button } = await import('thestralui/button')
      return (
        <Button testID="control" onPress={activate} opacity="1 press:0.7">
          <Glass interactive borderWidth={2}>
            <View testID="label" />
          </Glass>
        </Button>
      )
    }
  )
  try {
    const [effect] = find('GlassView')
    const button = find('View').find((node) => node.props.testID === 'control')!
    expect(effect.props.isInteractive).toBe(false)
    expect(effect.props.onResponderGrant).toBeUndefined()
    await act(async () => button.props.onResponderGrant(pressEvent()))
    expect(style(button).opacity).toBe(0.7)
    await act(async () => button.props.onResponderRelease(pressEvent()))
    expect(style(button).opacity).toBe(1)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('a Button slotted onto Glass delegates its only press to the material', async () => {
  const activate = vi.fn()
  const { tree, find, style } = await loadGlass(
    full,
    'light',
    'regular',
    async (Glass, View) => {
      const { Button } = await import('thestralui/button')
      return (
        <Button asChild onPress={activate} opacity="1 press:0.7">
          <Glass interactive>
            <View testID="label" />
          </Glass>
        </Button>
      )
    }
  )
  try {
    const [effect] = find('GlassView')
    expect(effect.props.isInteractive).toBe(true)
    const before = style(effect)
    await act(async () => effect.props.onResponderGrant(pressEvent()))
    expect(style(effect)).toEqual(before)
    await act(async () => effect.props.onResponderRelease(pressEvent()))
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('disabling Glass removes touch feedback and preserves its content instance', async () => {
  const activate = vi.fn()
  const { tree, find } = await loadGlass(full, 'light', 'regular', (Glass, View) => {
    function Control() {
      const [disabled, setDisabled] = useState(false)
      return (
        <>
          <View testID="toggle" onPress={() => setDisabled((value) => !value)} />
          <Glass interactive disabled={disabled} onPress={activate}>
            <View testID="label" />
          </Glass>
        </>
      )
    }
    return <Control />
  })
  try {
    const [effect] = find('GlassView')
    const label = find('View').find((node) => node.props.testID === 'label')
    const toggle = find('View').find((node) => node.props.testID === 'toggle')!
    await pressControl(toggle)
    expect(effect.props.isInteractive).toBe(false)
    expect(effect.props.onResponderGrant).toBeUndefined()
    expect(find('View').find((node) => node.props.testID === 'label')).toBe(label)
    await pressControl(toggle)
    expect(effect.props.isInteractive).toBe(true)
    await pressControl(effect)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['BlurView', 'View'] as const)(
  '%s supplies whole-control press feedback in the fallback',
  async (name) => {
    const { tree, find, style } = await loadGlass(
      name === 'View' ? {} : { BlurView: name },
      'light',
      'regular',
      (Glass, View) => (
        <Glass
          testID="control"
          interactive
          role="button"
          onPress={() => {}}
          opacity={undefined}
        >
          <View testID="label" />
        </Glass>
      )
    )
    try {
      const host = find(name).find((n) => n.props.testID === 'control')!
      expect(style(host).opacity ?? 1).toBe(1)
      await act(async () => host.props.onResponderGrant(pressEvent()))
      expect(style(host).opacity).toBeLessThan(1)
      await act(async () => host.props.onResponderTerminate(pressEvent()))
      expect(style(host).opacity ?? 1).toBe(1)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

afterEach(() => vi.unstubAllEnvs())

test('Liquid Glass renders the native GlassView with token-resolved props', async () => {
  const { tree, find, style, tintLayers } = await loadGlass(full, 'light', 'clear', {
    tint: 'color/50',
  })
  const [outer] = find('GlassView')
  expect(outer.props).toMatchObject({
    glassEffectStyle: 'clear',
    isInteractive: false,
    colorScheme: 'light',
  })
  expect(outer.props.tintColor).toBe('rgba(0,0,0,0.5)')
  expect(tintLayers(outer)).toHaveLength(0)
  expect(style(outer)).toMatchObject({ borderTopLeftRadius: expect.any(Number) })
  expect(style(outer).paddingTop).toEqual(expect.any(Number))
  expect(find('GlassView')).toHaveLength(2)
  expect(find('GlassContainer')[0].props.spacing).toBe(style(outer).paddingTop)
  expect(tree.root.findAll((node) => node.props.accessible === true)).toHaveLength(0)
  await act(async () => tree.unmount())
})

test('Liquid Glass follows the resolved scheme of a named palette', async () => {
  const { tree, find } = await loadGlass(full, 'light', 'regular', (Glass, View) => (
    <View>
      <View theme="ocean">
        <Glass testID="inherited" />
      </View>
      <Glass testID="direct" theme="ocean" />
      <View theme="darkness">
        <Glass testID="lookalike" />
      </View>
    </View>
  ))
  try {
    expect(
      find('GlassView').map((node) => [node.props.testID, node.props.colorScheme])
    ).toEqual([
      ['inherited', 'dark'],
      ['direct', 'dark'],
      ['lookalike', 'light'],
    ])
  } finally {
    await act(async () => tree.unmount())
  }
})

test('neighbours share an active native container and their controls receive presses', async () => {
  vi.stubGlobal('nativeFabricUIManager', {})
  const pressed = vi.fn()
  const { tree, find, style } = await loadGlass(
    full,
    'light',
    'regular',
    (Glass, View) => (
      <Glass.Group testID="group">
        <Glass testID="first" interactive surface="ink">
          <View accessibilityRole="button" accessibilityLabel="Save" onPress={pressed} />
        </Glass>
        <Glass testID="second" />
      </Glass.Group>
    )
  )

  try {
    const [group] = find('GlassContainer')
    const [first, second] = hostChildren(group)
    expect([first.type, second.type]).toEqual(['GlassView', 'GlassView'])
    expect(first.props.isInteractive).toBe(false)
    expect(second.props.isInteractive).toBe(false)
    expect([undefined, 'auto']).toContain(
      first.props.pointerEvents ?? style(first).pointerEvents
    )
    const [action] = hostChildren(first)
    expect(hostChildren(first)).toHaveLength(1)
    expect(action.props.accessibilityRole).toBe('button')
    expect(action.props.accessibilityLabel).toBe('Save')
    await pressControl(action)
    expect(pressed).toHaveBeenCalledOnce()
    expect(group.props.spacing).toBe(0)

    await act(async () => a11y.change(true))
    expect(find('GlassContainer')).toEqual([group])
    expect(find('GlassView')).toEqual([first, second])
    expect(hostChildren(first)).toEqual([action])
  } finally {
    vi.unstubAllGlobals()
    await act(async () => tree.unmount())
  }
})

const shapeCases = [
  { name: 'capsule', props: { rounded: 'full' }, corners: [9999, 9999, 9999, 9999] },
  { name: 'fixed radius', props: { borderRadius: 9 }, corners: [9, 9, 9, 9] },
  {
    name: 'mixed corners',
    props: {
      style: [
        { borderCurve: 'continuous', borderTopLeftRadius: 9999 },
        { borderTopRightRadius: 13 },
      ],
      borderBottomLeftRadius: 3,
    },
    corners: [9999, 13, 0, 3],
  },
  { name: 'square', props: {}, corners: [0, 0, 0, 0] },
  {
    name: 'sheet',
    props: { borderTopLeftRadius: 24, borderTopRightRadius: 24 },
    corners: [24, 24, 0, 0],
  },
  {
    name: 'logical LTR',
    props: { borderTopStartRadius: 16, borderEndEndRadius: 8, direction: 'ltr' },
    corners: [16, 0, 8, 0],
  },
  {
    name: 'logical RTL',
    props: { borderTopStartRadius: 16, borderEndEndRadius: 8, direction: 'rtl' },
    corners: [0, 16, 0, 8],
  },
] as const

test.each(['GlassView', 'BlurView', 'View'] as const)(
  '%s keeps a full radius circular across wide, narrow and near-square layouts',
  expectCapsuleAfterResize
)

test('an inset capsule gets its first radius from the Fabric host and preserves its ref', async () => {
  const handle = { getNativeRef: () => ({ offsetWidth: 360, offsetHeight: 200 }) }
  const ref = vi.fn()
  const { tree, find, style, tintLayers } = await loadGlass(
    full,
    'light',
    'regular',
    (Glass, View) => (
      <Glass ref={ref} position="absolute" inset={0} rounded="full" overflow="hidden">
        <View testID="label" />
      </Glass>
    ),
    undefined,
    (el) => (el.type === 'GlassView' ? handle : null)
  )
  try {
    const [effect] = find('GlassView')
    expect(ref).toHaveBeenCalledWith(handle)
    expect(style(effect).borderTopLeftRadius).toBe(100)
    expect(tintLayers(effect)).toHaveLength(0)
    expect(find('View').some((node) => node.props.testID === 'label')).toBe(true)
  } finally {
    await act(async () => tree.unmount())
  }
  expect(ref).toHaveBeenLastCalledWith(null)
})

test.each([0, 4])(
  'a fitted glass surface discards an authored %i-unit border and contains its label',
  async (borderWidth) => {
    const { tree, find, style } = await loadGlass(
      full,
      'light',
      'regular',
      (Glass, View) => (
        <Glass testID="surface" rounded="full" borderWidth={borderWidth} tint="ink/80">
          <View testID="label" />
        </Glass>
      )
    )
    try {
      const [effect] = find('GlassView')
      expect(hostChildren(effect).map((node) => node.props.testID)).toEqual(['label'])
      expect(effect.props.tintColor).toBe('rgba(20,19,21,0.8)')
      for (const [width, height] of [
        [378, 324],
        [360, 40],
        [44, 160],
      ]) {
        await layoutFrame(() =>
          effect.props.onLayout({ nativeEvent: { layout: { width, height } } })
        )
        expect(style(effect).borderTopLeftRadius).toBe(Math.min(width, height) / 2)
        expect(style(effect).borderTopWidth).toBeUndefined()
        expect(style(effect).borderWidth).toBeUndefined()
      }
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('fixed bounds fit before measurement and a position change preserves the shape', async () => {
  const onRender = vi.fn()
  const onLayout = vi.fn()
  const { tree, find, style } = await loadGlass(full, 'light', 'regular', (Glass) => (
    <Profiler id="surface" onRender={onRender}>
      <Glass width={360} height={200} rounded="full" onLayout={onLayout} />
    </Profiler>
  ))
  try {
    const [effect] = find('GlassView')
    expect(style(effect).borderTopLeftRadius).toBe(100)
    const layout = { x: 0, y: 0, width: 360, height: 180 }
    await act(async () => effect.props.onLayout({ nativeEvent: { layout } }))
    expect(style(effect).borderTopLeftRadius).toBe(90)
    onRender.mockClear()
    const moved = { nativeEvent: { layout: { ...layout, y: 48 } } }
    await act(async () => effect.props.onLayout(moved))
    expect(onLayout).toHaveBeenLastCalledWith(moved)
    expect(onRender).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('blur retains measured corners when maxHeight keeps its frame unchanged', async () => {
  const { tree, find, style } = await loadGlass(
    { BlurView: 'BlurView' },
    'light',
    'regular',
    (Glass, View) => {
      function Fixture() {
        const [height, setHeight] = useState(180)
        return (
          <Glass width={360} height={height} maxHeight={180} rounded="full">
            <View testID="resize" onPress={() => setHeight(300)} />
          </Glass>
        )
      }
      return <Fixture />
    }
  )
  try {
    const [effect] = find('BlurView')
    const layout = { x: 0, y: 0, width: 360, height: 180 }
    await act(async () => effect.props.onLayout({ nativeEvent: { layout } }))
    await pressControl(find('View').find((node) => node.props.testID === 'resize')!)
    expect(style(effect)).toMatchObject({
      height: 300,
      maxHeight: 180,
      borderTopLeftRadius: 90,
    })
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(['GlassView', 'BlurView'] as const)(
  '%s uses its latest frame when a mounted square becomes a capsule',
  async (host) => {
    let width = 160
    let height = 80
    const { tree, find, style } = await loadGlass(
      { [host]: host },
      'light',
      'regular',
      (Glass, View) => {
        function Shape() {
          const [step, setStep] = useState(0)
          return (
            <Glass borderRadius={[12, 9999, 0, 9999][step]}>
              <View testID="change-shape" onPress={() => setStep(step + 1)} />
            </Glass>
          )
        }
        return <Shape />
      },
      undefined,
      (element) =>
        host === 'GlassView' && element.type === host
          ? { getNativeRef: () => ({ offsetWidth: width, offsetHeight: height }) }
          : null
    )
    try {
      const [material] = find(host)
      const change = find('View').find((node) => node.props.testID === 'change-shape')!
      const layout = () =>
        material.props.onLayout?.({ nativeEvent: { layout: { width, height } } })
      await act(async () => layout())
      width = 120
      height = 48
      await act(async () => layout())
      await pressControl(change)
      expect(style(material).borderRadius).toBeCloseTo(24)
      await pressControl(change)
      width = 45
      height = 160
      await act(async () => layout())
      await pressControl(change)
      expect(style(material).borderRadius).toBeCloseTo(22.5)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test('square headers forward layout without reading Fabric or scheduling a render', async () => {
  const getNativeRef = vi.fn(() => ({ offsetWidth: 390, offsetHeight: 64 }))
  const onRender = vi.fn()
  const onLayout = vi.fn()
  const { tree, find } = await loadGlass(
    full,
    'light',
    'regular',
    (Glass) => (
      <Profiler id="header" onRender={onRender}>
        <Glass onLayout={onLayout} />
      </Profiler>
    ),
    undefined,
    (el) => (el.type === 'GlassView' ? { getNativeRef } : null)
  )
  try {
    onRender.mockClear()
    const event = { nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 64 } } }
    await act(async () => find('GlassView')[0].props.onLayout(event))
    expect(onLayout).toHaveBeenCalledWith(event)
    expect(getNativeRef).not.toHaveBeenCalled()
    expect(onRender).not.toHaveBeenCalled()
  } finally {
    await act(async () => tree.unmount())
  }
})

test('one overlap factor scales even the corners away from the limiting edge', async () => {
  const { tree, find, style, tintLayers } = await loadGlass(full, 'light', 'regular', {
    direction: 'rtl',
    borderRadius: undefined,
    borderTopLeftRadius: 20,
    borderTopStartRadius: 140,
    borderBottomEndRadius: 60,
    borderBottomStartRadius: 100,
    onLayout: vi.fn(),
  })
  const [effect] = find('GlassView')
  try {
    // The right edge is 120 high and its radii total 240. All four shrink by half.
    const layout = { x: 0, y: 0, width: 180, height: 120 }
    await act(async () => effect.props.onLayout({ nativeEvent: { layout } }))
    expect(style(effect)).toMatchObject({
      borderTopLeftRadius: 10,
      borderTopRightRadius: 70,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 50,
    })
    expect(style(effect).borderTopStartRadius).toBeUndefined()
    expect(tintLayers(effect)).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(shapeCases)(
  'material host owns the clipped $name shape',
  async ({ props, corners }) => {
    vi.stubGlobal('nativeFabricUIManager', {})
    try {
      for (const host of ['GlassView', 'BlurView'] as const) {
        const { tree, find, style, tintLayers } = await loadGlass(
          { [host]: host },
          'light',
          'regular',
          { borderRadius: undefined, ...props }
        )
        const [effect] = find(host)
        const layout = { x: 0, y: 0, width: 20000, height: 20000 }
        await act(async () => effect.props.onLayout?.({ nativeEvent: { layout } }))
        expect(effect.props.testID).toBe('outer')
        const tints = tintLayers(effect)
        expect(tints).toHaveLength(host === 'GlassView' ? 0 : 2)
        expect(style(effect)).toMatchObject({
          overflow: 'hidden',
          ...('style' in props ? { borderCurve: 'continuous' } : {}),
          borderTopLeftRadius: corners[0],
          borderTopRightRadius: corners[1],
          borderBottomRightRadius: corners[2],
          borderBottomLeftRadius: corners[3],
        })
        for (const tint of tints) expect(style(tint).overflow).toBeUndefined()
        expect(style(effect).paddingTop).toEqual(expect.any(Number))
        for (const tint of tints) expect(style(tint).paddingTop).toBeUndefined()
        await act(async () => tree.unmount())
      }
    } finally {
      vi.unstubAllGlobals()
    }
  }
)

test('without Liquid Glass it falls back to expo-blur with a token tint layer', async () => {
  const { tree, find, style, tintLayers } = await loadGlass(
    { BlurView: 'BlurView' },
    'light',
    'clear',
    { tint: 'color/50' }
  )
  const [outer] = find('BlurView')
  expect(outer.props).toMatchObject({
    tint: 'systemUltraThinMaterialLight',
    intensity: 50,
  })
  expect(find('GlassView')).toHaveLength(0)
  expect(find('GlassContainer')).toHaveLength(0)
  expect(tintLayers(outer)).toHaveLength(2)
  expect(tintLayers(find('BlurView')[1])).toHaveLength(1)
  expect(style(tintLayers(outer)[0]).backgroundColor).toBe('rgba(0,0,0,0.5)')
  expect(style(tintLayers(find('BlurView')[1])[0]).backgroundColor).toBe(
    'rgba(255,255,255,0.25)'
  )
  await act(async () => tree.unmount())
})

test('with neither module it renders the solid theme surface', async () => {
  const { tree, find, style, frame } = await loadGlass(
    undefined,
    'light',
    'clear',
    { tint: 'color/50' },
    { Glass, ThestralUIProvider, View, createThestralUI }
  )
  expect(tree.root.findAllByType(Glass)).toHaveLength(2)
  expect(find('GlassView')).toHaveLength(0)
  expect(find('BlurView')).toHaveLength(0)
  expect(style(frame()).backgroundColor).toBeTruthy()
  expect(style(frame()).backgroundColor).toBe('#fff')
  await act(async () => tree.unmount())
})

test.each(materials)(
  'Liquid Glass passes $glassStyle tints to UIKit in $theme',
  async ({ theme, glassStyle, ink }) => {
    const { tree, find, style, tintLayers } = await loadGlass(full, theme, glassStyle)
    const [outer, inner] = find('GlassView')
    expect(outer.props).toMatchObject({
      glassEffectStyle: glassStyle,
      isInteractive: false,
      colorScheme: theme,
    })
    expect(outer.props.tintColor).toBe(ink)
    expect(inner.props.tintColor).toBeUndefined()
    expect(tintLayers(outer)).toHaveLength(0)
    expect(style(outer)).toMatchObject({
      borderTopLeftRadius: expect.any(Number),
      overflow: 'hidden',
    })
    expect(style(outer).paddingTop).toEqual(expect.any(Number))
    expect(find('GlassView')).toHaveLength(2)
    expect(find('GlassContainer')[0].props.spacing).toEqual(expect.any(Number))
    // Glass adds no accessibility nodes of its own
    expect(tree.root.findAll((node) => node.props.accessible === true)).toHaveLength(0)
    await act(async () => tree.unmount())
  }
)

test.each(materials)(
  'expo-blur samples the Android backdrop for $glassStyle with the $theme tint',
  async ({ theme, glassStyle, ink, intensity }) => {
    vi.stubEnv('TEST_NATIVE_PLATFORM', 'android')
    const { Platform } = await import('react-native')
    const original = { OS: Platform.OS, Version: Platform.Version }
    Object.assign(Platform, { OS: 'android', Version: 36 })
    try {
      const { tree, find, style, tintLayers } = await loadGlass(
        { BlurView: 'BlurView', BlurTargetView: 'BlurTargetView' },
        theme,
        glassStyle
      )
      const [outer, inner] = find('BlurView')
      for (const view of [outer, inner]) {
        expect(view.props).toMatchObject({
          blurMethod: 'dimezisBlurViewSdk31Plus',
          blurTarget: { current: { nativeTag: 42 } },
          intensity,
          tint:
            theme === 'dark'
              ? 'systemUltraThinMaterialDark'
              : 'systemUltraThinMaterialLight',
        })
      }
      expect(find('GlassView')).toHaveLength(0)
      expect(find('GlassContainer')).toHaveLength(0)
      expect(tintLayers(outer)).toHaveLength(2)
      expect(style(tintLayers(outer)[0])).toMatchObject({
        backgroundColor: ink,
        pointerEvents: 'none',
      })
      expect(tintLayers(inner)).toHaveLength(1)
      expect(style(tintLayers(inner)[0]).backgroundColor).toBe(
        theme === 'dark' ? 'rgba(0,0,0,0.68)' : 'rgba(255,255,255,0.68)'
      )
      expect(style(tintLayers(inner)[0]).pointerEvents).toBe('none')
      await act(async () => tree.unmount())
    } finally {
      Object.assign(Platform, original)
    }
  }
)

test.each(materials)(
  'iOS blur draws $glassStyle with the $theme tint',
  async ({ theme, glassStyle, ink, intensity: iosIntensity, white }) => {
    const { tree, find, style, tintLayers } = await loadGlass(
      { BlurView: 'BlurView' },
      theme,
      glassStyle
    )
    const [outer, inner] = find('BlurView')
    expect(outer.props).toMatchObject({
      tint: 'systemUltraThinMaterialLight',
      intensity: iosIntensity,
    })
    expect(inner.props).toMatchObject({
      tint: 'systemUltraThinMaterialLight',
      intensity: iosIntensity,
    })
    expect(find('GlassView')).toHaveLength(0)
    expect(find('GlassContainer')).toHaveLength(0)
    expect(tintLayers(outer)).toHaveLength(2)
    expect(style(tintLayers(outer)[0])).toMatchObject({
      backgroundColor: ink,
      pointerEvents: 'none',
    })
    expect(tintLayers(inner)).toHaveLength(1)
    expect(style(tintLayers(inner)[0])).toMatchObject({
      backgroundColor: white,
      pointerEvents: 'none',
    })
    await act(async () => tree.unmount())
  }
)

test.each([
  ['light', '#141315', '#fff'],
  ['dark', '#f6f6f6', '#000'],
] as const)(
  'with neither module it renders the solid %s surfaces',
  async (theme, ink, background) => {
    const { tree, find, style, frame } = await loadGlass({}, theme)
    expect(find('GlassView')).toHaveLength(0)
    expect(find('BlurView')).toHaveLength(0)
    expect(style(frame()).backgroundColor).toBe(ink)
    expect(
      style(find('View').find((node) => node.props.testID === 'inner')!).backgroundColor
    ).toBe(background)
    await act(async () => tree.unmount())
  }
)

test('a missing optional peer is detected safely by the real loader', async () => {
  const { tree, find } = await loadGlass()
  ;(globalThis as any).expo = { modules: { ExpoGlassEffect: {}, ExpoBlur: {} } }
  const { loadGlassModules } = await import('../glass/src/nativeModules')
  expect(loadGlassModules()).toEqual({})
  delete (globalThis as any).expo
  expect(loadGlassModules()).toEqual({})
  expect(find('GlassView')).toHaveLength(0)
  expect(find('BlurView')).toHaveLength(0)
  await act(async () => tree.unmount())

  const entry = await loadGlass(undefined, 'light', 'clear', {})
  expect(entry.style(entry.frame()).backgroundColor).toBeTruthy()
  await act(async () => entry.tree.unmount())
})

test('UIKit owns transparency changes without replacing the glass or its children', async () => {
  a11y.initial = true
  const { tree, find, tintLayers } = await loadGlass(full)
  const [group] = find('GlassContainer')
  const surfaces = find('GlassView')
  expect(surfaces).toHaveLength(2)
  for (const reduced of [false, true]) {
    await act(async () => a11y.change(reduced))
    expect(find('GlassContainer')).toEqual([group])
    expect(find('GlassView')).toEqual(surfaces)
    expect(tintLayers(surfaces[0])).toHaveLength(0)
  }
  await act(async () => tree.unmount())
})

test.each([
  ['light', '#141315', '#fff'],
  ['dark', '#f6f6f6', '#000'],
] as const)(
  'portable glass preserves the %s solid palette through a transparency cycle',
  async (theme, ink, background) => {
    a11y.initial = true
    const glass = await loadGlass({ BlurView: 'BlurView' }, theme)
    try {
      expectSolidSurfaces(glass, ink, background)
      await act(async () => a11y.change(false))
      expect(glass.find('BlurView')).toHaveLength(2)
      await act(async () => a11y.change(true))
      expectSolidSurfaces(glass, ink, background)
    } finally {
      await act(async () => glass.tree.unmount())
    }
  }
)

test('Reduce Transparency restores the dark solid surfaces after blur', async () => {
  const glass = await loadGlass({ BlurView: 'BlurView' }, 'dark')
  expect(glass.find('BlurView')).toHaveLength(2)
  await act(async () => a11y.change(true))
  expectSolidSurfaces(glass, '#f6f6f6', '#000')
  await act(async () => glass.tree.unmount())
})

test('Glass warns for a resolved opaque tint and accepts an explicit reason or a 60% tint', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    const { tree, find } = await loadGlass(full, 'dark', 'regular', (Glass) => (
      <Glass.Group>
        <Glass testID="named" tint="ink" />
        <Glass testID="blank" tint="ink/87" opaqueTint=" " />
        <Glass
          testID="reason"
          tint="ink/90"
          opaqueTint="Keep the protected preview unreadable."
        />
        <Glass testID="limit" tint="ink/60" />
      </Glass.Group>
    ))
    try {
      expect(
        warn.mock.calls.filter(([message]) => String(message).startsWith('Glass tint'))
      ).toEqual([
        [expect.stringContaining('Glass tint "ink" has 100% opacity')],
        [expect.stringContaining('Glass tint "ink/87" has 87% opacity')],
      ])
      const effects = find('GlassView')
      expect(effects.map((view) => view.props.tintColor)).toEqual([
        '#f6f6f6',
        'rgba(246,246,246,0.87)',
        'rgba(246,246,246,0.9)',
        'rgba(246,246,246,0.6)',
      ])
      expect(effects.every((view) => view.props.opaqueTint === undefined)).toBe(true)
    } finally {
      await act(async () => tree.unmount())
    }
  } finally {
    warn.mockRestore()
  }
})

test('system contrast and transparency adapt a fallback without an opaque caller tint', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const glass = await loadGlass({ BlurView: 'BlurView' }, 'dark', 'regular', {
    tint: 'ink/40',
    surface: 'ink',
  })
  const overlay = () =>
    glass.style(glass.tintLayers(glass.find('BlurView')[0])[0]).backgroundColor
  try {
    expect(overlay()).toBe('rgba(246,246,246,0.4)')
    await act(async () => a11y.contrastEvents.get('darkerSystemColorsChanged')!(true))
    expect(overlay()).toBe('rgba(246,246,246,0.7)')
    await act(async () => a11y.change(true))
    expectSolidSurfaces(glass, '#f6f6f6', '#000')
    await act(async () => a11y.change(false))
    expect(overlay()).toBe('rgba(246,246,246,0.7)')
    await act(async () => a11y.contrastEvents.get('darkerSystemColorsChanged')!(false))
    expect(overlay()).toBe('rgba(246,246,246,0.4)')
    expect(
      warn.mock.calls.filter(([message]) => String(message).startsWith('Glass tint'))
    ).toEqual([])
  } finally {
    await act(async () => glass.tree.unmount())
    warn.mockRestore()
  }
})

test('Glass warns when an authored dynamic theme tint hides the material only in Increase Contrast', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const glass = await loadGlass(full, 'light', 'regular', { tint: 'dynamicGlass' })
  try {
    expect(
      warn.mock.calls.filter(([message]) => String(message).startsWith('Glass tint'))
    ).toEqual([[expect.stringContaining('Glass tint "dynamicGlass" has 93.33% opacity')]])
    expect(glass.find('GlassView')[0].props.tintColor.dynamic).toMatchObject({
      highContrastLight: '#fffe',
      highContrastDark: '#111d',
    })
  } finally {
    await act(async () => glass.tree.unmount())
    warn.mockRestore()
  }
})

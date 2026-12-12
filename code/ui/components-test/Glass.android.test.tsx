import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  a11y,
  expectCapsuleAfterResize,
  expectSolidSurfaces,
  hostChildren,
  loadGlass,
  materialCases,
  pressControl,
  themes,
} from './glassNativeFixture'

const blur = { BlurView: 'BlurView', BlurTargetView: 'BlurTargetView' }

test.each(['BlurView', 'View'] as const)(
  '%s keeps a full radius circular across wide, narrow and near-square layouts',
  expectCapsuleAfterResize
)

test('Android blur clips the overlay with its physical RTL radii', async () => {
  const { tree, find, style, tintLayers } = await loadGlass(blur, 'light', 'regular', {
    borderRadius: undefined,
    direction: 'rtl',
    borderTopStartRadius: 24,
    borderBottomEndRadius: 8,
    tint: 'color/50',
  })
  const [effect] = find('BlurView')
  const layout = { x: 0, y: 0, width: 120, height: 64 }
  await act(async () => effect.props.onLayout({ nativeEvent: { layout } }))
  const [overlay] = tintLayers(effect)
  expect(style(effect)).toMatchObject({
    borderTopLeftRadius: 0,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
  })
  expect(style(overlay).overflow).toBeUndefined()
  expect(style(overlay).borderBottomLeftRadius).toBeUndefined()
  await act(async () => tree.unmount())
})

test('Android keeps the child press target above its tint and on the solid fallback', async () => {
  const pressed = vi.fn()
  const { tree, find, style } = await loadGlass(blur, 'light', 'clear', (Glass, View) => (
    <Glass.Group>
      <Glass testID="surface" tint="color/50" interactive>
        <View accessibilityRole="button" accessibilityLabel="Save" onPress={pressed} />
      </Glass>
    </Glass.Group>
  ))
  try {
    const [effect] = find('BlurView')
    const [tint, action] = hostChildren(effect)
    expect(effect.props.isInteractive).toBeUndefined()
    expect(tint.props.pointerEvents ?? style(tint).pointerEvents).toBe('none')
    expect(action.props.accessibilityLabel).toBe('Save')
    await pressControl(action)
    await act(async () => a11y.change(true))
    expect(find('BlurView')).toHaveLength(0)
    const solid = find('View').find((node) => node.props.testID === 'surface')!
    const [solidAction] = hostChildren(solid)
    expect(solidAction.props.accessibilityLabel).toBe('Save')
    await pressControl(solidAction)
    expect(pressed).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(materialCases)(
  'Android samples a sibling target with a themed $glassStyle material in $theme',
  async ({ theme, glassStyle, ink, intensity }) => {
    const { tree, find, style, tintLayers } = await loadGlass(blur, theme, glassStyle)
    const [outer, inner] = find('BlurView')
    const target = find('BlurTargetView')[0]
    expect(target.findByProps({ testID: 'background-media' })).toBeTruthy()
    expect(target.findAll((n) => n.type === outer.type)).toHaveLength(0)
    for (const view of [outer, inner]) {
      expect(view.props).toMatchObject({
        tint:
          theme === 'dark'
            ? 'systemUltraThinMaterialDark'
            : 'systemUltraThinMaterialLight',
        blurTarget: { current: { nativeTag: 42 } },
        blurMethod: 'dimezisBlurViewSdk31Plus',
        intensity,
      })
    }
    expect(find('GlassView')).toHaveLength(0)
    expect(find('GlassContainer')).toHaveLength(0)
    // The outer query includes its nested glass. Each host owns just one tint.
    expect(tintLayers(outer)).toHaveLength(2)
    expect(tintLayers(inner)).toHaveLength(1)
    expect(style(tintLayers(outer)[0])).toMatchObject({
      backgroundColor: ink,
      pointerEvents: 'none',
    })
    expect(style(tintLayers(inner)[0]).backgroundColor).toBe(
      theme === 'dark' ? 'rgba(0,0,0,0.68)' : 'rgba(255,255,255,0.68)'
    )
    expect(style(tintLayers(inner)[0]).pointerEvents).toBe('none')
    await act(async () => tree.unmount())
  }
)

test.each(themes)(
  'Android draws the solid $theme surfaces when blur is unavailable or transparency is reduced',
  async ({ theme, surface, background }) => {
    const unavailable = await loadGlass({}, theme)
    expectSolidSurfaces(unavailable, surface, background)
    await act(async () => unavailable.tree.unmount())

    a11y.initial = true
    const reduced = await loadGlass(blur, theme)
    expectSolidSurfaces(reduced, surface, background)
    await act(async () => a11y.change(false))
    expect(reduced.find('BlurView')).toHaveLength(2)
    await act(async () => reduced.tree.unmount())
  }
)

test('GlassButton preserves the icon and label content in Android blur', async () => {
  const activate = vi.fn()
  const { tree, find } = await loadGlass(blur, 'dark', 'clear', async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <GlassButton
        title="Find"
        systemImage="magnifyingglass"
        aria-label="Find places"
        onPress={activate}
      >
        <View testID="search-icon" />
      </GlassButton>
    )
  })
  const [surface] = find('BlurView')
  expect(hostChildren(surface).at(-1)?.props.testID).toBe('search-icon')
  expect(surface.props.accessibilityLabel).toBe('Find places')
  await pressControl(surface)
  expect(activate).toHaveBeenCalledOnce()
  await act(async () => tree.unmount())
})

test.each(themes)(
  'Android provides a solid tonal surface without a sampling target in $theme',
  async ({ theme, surface, background }) => {
    const screen = await loadGlass({ BlurView: 'BlurView' }, theme)
    try {
      expectSolidSurfaces(screen, surface, background)
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test('Android regular Save keeps light text on a dark tonal surface while enabled', async () => {
  const screen = await loadGlass(
    { BlurView: 'BlurView' },
    'dark',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/action')
      return (
        <GlassButton
          testID="save"
          title="Save"
          shape="roundedRectangle"
          onPress={() => {}}
        />
      )
    }
  )
  try {
    const surface = screen.find('View').find((n) => n.props.testID === 'save')!
    expect(screen.style(surface).backgroundColor).toBe('#000')
    const label = screen.find('Text').find((n) => n.props.children === 'Save')!
    expect(screen.style(label).color).toBe('#fff')
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android below API 31 keeps a tonal surface when the Expo peer and media are present', async () => {
  const { Platform } = await import('react-native')
  const version = Platform.Version
  Object.assign(Platform, { Version: 30 })
  try {
    const scene = await loadGlass(blur, 'dark')
    try {
      expect(scene.find('BlurTargetView')).toHaveLength(0)
      expectSolidSurfaces(scene, '#f6f6f6', '#000')
    } finally {
      await act(async () => scene.tree.unmount())
    }
  } finally {
    Object.assign(Platform, { Version: version })
  }
})

test('Android prominent actions use one filled target with a sampling target present', async () => {
  const activate = vi.fn()
  const screen = await loadGlass(blur, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <GlassButton
        testID="pay"
        title="Pay"
        prominent
        tint="ink/60"
        surface="ink"
        onPress={activate}
      />
    )
  })
  try {
    expect(screen.find('BlurView')).toHaveLength(0)
    const button = screen.find('View').find((node) => node.props.testID === 'pay')!
    expect(screen.style(button).backgroundColor).toBe('#141315')
    expect(screen.style(button).minHeight).toBe(48)
    await pressControl(button)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('a Material action exposes its new enabled state to accessibility after editing', async () => {
  const screen = await loadGlass(blur, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    const { useState } = await import('react')
    function FormAction() {
      const [disabled, setDisabled] = useState(true)
      return (
        <>
          <GlassButton
            prominent
            title="Edit"
            testID="edit"
            onPress={() => setDisabled((value) => !value)}
          />
          <GlassButton
            prominent
            title="Create"
            testID="create"
            disabled={disabled}
            onPress={() => {}}
          />
        </>
      )
    }
    return <FormAction />
  })
  const disabledState = () => {
    const host = screen.find('View').find((view) => view.props.testID === 'create')!
    return host.props.accessibilityState?.disabled ?? host.props['aria-disabled']
  }
  try {
    const edit = screen.find('View').find((view) => view.props.testID === 'edit')!
    expect(disabledState()).toBe(true)
    await pressControl(edit)
    expect(disabledState()).toBe(false)
    await pressControl(edit)
    expect(disabledState()).toBe(true)
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android gives a compact filled action one full target and expands its fill for large text', async () => {
  const activate = vi.fn()
  const screen = await loadGlass(blur, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    return (
      <GlassButton
        testID="sort"
        title="Sort"
        filled
        compactHeight={30}
        surface="ink"
        onPress={activate}
      />
    )
  })
  try {
    const action = screen.find('View').find((node) => node.props.testID === 'sort')!
    const [layer, content] = hostChildren(action)
    const fill = hostChildren(layer)[0]
    expect(screen.style(action)).toMatchObject({
      minHeight: 48,
      backgroundColor: 'transparent',
    })
    expect(layer.props.pointerEvents ?? screen.style(layer).pointerEvents).toBe('none')
    expect(screen.style(fill)).toMatchObject({
      height: 30,
      backgroundColor: '#141315',
    })
    await act(async () =>
      content.props.onLayout({
        nativeEvent: { layout: { width: 100, height: 54, x: 0, y: 0 } },
      })
    )
    expect(screen.style(fill).height).toBe(54)
    await pressControl(action)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

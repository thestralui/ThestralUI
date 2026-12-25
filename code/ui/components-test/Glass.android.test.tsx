import { assertReducedGlass } from './assertReducedGlass'
import { useLayoutEffect, useState } from 'react'
import type { Token } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import {
  collectNativeFailures,
  expectRedactedRenderFailure,
} from './nativeControlDiagnostics'
import {
  a11y,
  expectCapsuleAfterResize,
  expectSolidSurfaces,
  hostChildren,
  loadGlass,
  loadSameStyle,
  materialCases,
  mockGlassPlatform,
  pressControl,
  themes,
} from './glassNativeFixture'

const blur = { BlurView: 'BlurView', BlurTargetView: 'BlurTargetView' }

test('Chart speaks localized samples independently of the plotted labels', async () => {
  const { tree, find } = await loadGlass(undefined, 'light', undefined, async () => {
    const { MessageProvider } = await import('@thestralui/core')
    const { Chart } = await import('@thestralui/glass/native')
    return (
      <MessageProvider messages={{ 'chart.dataPoint': '{value} um {label}' }}>
        <Chart
          label="Besuche"
          xAxisLabel="Uhrzeit"
          yAxisLabel="Anzahl"
          mark="bar"
          locale="de-DE"
          height={184}
          data={[
            { label: '10 Uhr', value: 12.5 },
            { label: '11 Uhr', value: NaN },
            { label: '12 Uhr', value: 16, valueLabel: '16 Besuche' },
          ]}
        />
      </MessageProvider>
    )
  })
  try {
    const [plot] = find('MaterialChartView')
    expect(plot.props.configuration).toMatchObject({
      xAxisLabel: 'Uhrzeit',
      yAxisLabel: 'Anzahl',
      points: [
        {
          label: '10 Uhr',
          value: 12.5,
          valueLabel: '12,5',
          spokenValue: '12,5 um 10 Uhr',
        },
        {
          label: '12 Uhr',
          value: 16,
          valueLabel: '16 Besuche',
          spokenValue: '16 Besuche um 12 Uhr',
        },
      ],
    })
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each([
  { sdk: 30, backdrop: false },
  { sdk: 30, backdrop: true },
  { sdk: 31, backdrop: true },
])(
  'public Android Glass on API $sdk retains its Material hosts and native actions with backdrop = $backdrop',
  async ({ sdk, backdrop }) => {
    mockGlassPlatform('android')
    const { Platform } = await import('react-native')
    Object.assign(Platform, { Version: sdk })
    vi.stubGlobal('expo', {
      modules: { ThestralMaterialControls: {}, ThestralMaterial: {} },
    })
    const save = vi.fn()
    const { tree, find, style } = await loadGlass(
      backdrop ? blur : undefined,
      'dark',
      undefined,
      async (Glass) => {
        const { GlassButton } = await import('@thestralui/glass/action')
        function Actions() {
          const [editing, setEditing] = useState(false)
          return (
            <Glass.Group>
              <Glass testID="panel" glassStyle="clear">
                <GlassButton
                  title="Edit"
                  systemImage="pencil"
                  onPress={() => setEditing((value) => !value)}
                />
                <GlassButton
                  title="Save"
                  systemImage="checkmark"
                  accessibilityLabel="Save changes"
                  testID="save"
                  prominent
                  disabled={!editing}
                  onPress={save}
                />
              </Glass>
            </Glass.Group>
          )
        }
        return <Actions />
      }
    )
    try {
      const { getNativeCapabilities } = await import('@thestralui/constants')
      expect(getNativeCapabilities()).toMatchObject({ platform: 'android', version: sdk })
      const [effect] = find('MaterialSurfaceView')
      const [edit, submit] = find('MaterialActionView')
      expect(find('MaterialBackdropView')).toHaveLength(backdrop ? 1 : 0)
      expect(find('MaterialSurfaceView')).toHaveLength(1)
      expect(effect.props).toMatchObject({
        elevated: false,
        dark: true,
        pointerEvents: 'none',
      })
      expect(effect.props.blurTag).toBeUndefined()
      expect(effect.props.intensity).toBeUndefined()
      expect(effect.props.elevated).toBe(false)
      expect(find('MaterialActionView')).toHaveLength(2)
      expect(find('BlurView')).toHaveLength(0)
      expect(find('GlassView')).toHaveLength(0)
      expect(find('Text')).toHaveLength(0)
      expect(edit.props.configuration).toMatchObject({
        title: 'Edit',
        systemImage: 'pencil',
      })
      expect(submit.props.configuration).toMatchObject({
        title: 'Save',
        label: 'Save changes',
        systemImage: 'checkmark',
        disabled: true,
      })
      expect(submit.props.onActivate).toBeUndefined()
      await act(async () => edit.props.onActivate())
      expect(submit.props.configuration.disabled).toBe(false)
      await act(async () =>
        submit.props.onIntrinsicSize({ nativeEvent: { width: 121, height: 58 } })
      )
      expect(style(submit)).toMatchObject({ width: 121, height: 58 })
      await act(async () => a11y.change(true))
      expect(find('MaterialSurfaceView')[0]).toBe(effect)
      expect(effect.props.blurTag).toBeUndefined()
      expect(find('MaterialActionView')[1]).toBe(submit)
      await act(async () => submit.props.onActivate())
      expect(save).toHaveBeenCalledOnce()
      await act(async () => edit.props.onActivate())
      expect(submit.props.configuration.disabled).toBe(true)
      expect(submit.props.onActivate).toBeUndefined()
      await act(async () => a11y.change(false))
      expect(effect.props.blurTag).toBeUndefined()
      expect(effect.props.intensity).toBeUndefined()
      expect(effect.props.elevated).toBe(false)
    } finally {
      await act(async () => tree.unmount())
    }
  }
)

test.each(['MaterialSurfaceView', 'MaterialBackdropView', 'MaterialActionView'])(
  'public Android Glass fails when %s is missing even with Expo Blur linked',
  async (missing) => {
    mockGlassPlatform('android')
    vi.stubGlobal('expo', {
      modules: { ThestralMaterialControls: {}, ThestralMaterial: {}, ExpoBlur: {} },
      getViewConfig: (_module: string, view: string) => (view === missing ? null : {}),
    })
    await expect(
      loadGlass(blur, 'light', undefined, async (Glass) => {
        const { GlassButton } = await import('@thestralui/glass/action')
        return (
          <Glass>
            <GlassButton title="Continue" onPress={vi.fn()} />
          </Glass>
        )
      })
    ).rejects.toThrow(`Missing native module ThestralMaterialControls.${missing}`)
  }
)

test.each([
  ['Glass', 'ThestralMaterialControls', 'MaterialSurfaceView'],
  ['GlassBackdrop', 'ThestralMaterialControls', 'MaterialBackdropView'],
  ['LivePhoto', 'ThestralMaterialControls', 'MaterialPhotoView'],
  ['PageIndicator', 'ThestralMaterial', 'MaterialPageTabs'],
  ['PageAdjustment', 'ThestralMaterial', 'MaterialPageControl'],
])(
  'production %s leaves no frame or press target when its view is missing',
  async (control, module, missing) => {
    mockGlassPlatform('android')
    vi.stubGlobal('expo', {
      modules: { ThestralMaterialControls: {}, ThestralMaterial: {} },
      getViewConfig: (_module: string, view: string) => (view === missing ? null : {}),
    })
    const report = vi.spyOn(console, 'error').mockImplementation(() => {})
    let failures: string[] = []
    const Child = vi.fn(() => null)
    let screen: Awaited<ReturnType<typeof loadGlass>> | undefined
    try {
      screen = await loadGlass(undefined, 'light', undefined, async (Glass) => {
        const { GlassBackdrop, LivePhoto, PageIndicator } =
          await import('@thestralui/glass/native')
        vi.stubEnv('NODE_ENV', 'production')
        failures = await collectNativeFailures()
        if (control === 'Glass')
          return (
            <Glass interactive backgroundColor="red" padding={20} onPress={vi.fn()}>
              <Child />
            </Glass>
          )
        if (control === 'GlassBackdrop')
          return (
            <GlassBackdrop content={<Child />}>
              <Child />
            </GlassBackdrop>
          )
        if (control === 'LivePhoto')
          return (
            <LivePhoto
              label="Photo"
              source={{ identifier: 'photo' }}
              poster={<Child />}
            />
          )
        return (
          <PageIndicator
            count={3}
            page={0}
            onPageChange={vi.fn()}
            accessibilityLabel="Photos"
          />
        )
      })
      expect(failures).toEqual([
        `[ThestralUI] ${control} on android: Missing native module ${module}.${missing}. Link it and rebuild the app.`,
      ])
      expectRedactedRenderFailure(report.mock.calls)
      expect(screen.tree.toJSON()).toBeNull()
      expect(Child).not.toHaveBeenCalled()
    } finally {
      await act(async () => screen?.tree.unmount())
      report.mockRestore()
    }
  }
)

test.each(['BlurView', 'View'] as const)(
  '%s keeps a full radius circular across wide, narrow and near-square layouts',
  expectCapsuleAfterResize
)

test('Android clips the native blur itself with physical RTL radii and adds no tint layer', async () => {
  const { tree, find, style, tintLayers } = await loadSameStyle(
    blur,
    'light',
    'regular',
    {
      borderRadius: undefined,
      direction: 'rtl',
      borderTopStartRadius: 24,
      borderBottomEndRadius: 8,
      tint: 'color/50',
    }
  )
  const [effect] = find('BlurView')
  const layout = { x: 0, y: 0, width: 120, height: 64 }
  await act(async () => effect.props.onLayout({ nativeEvent: { layout } }))
  expect(tintLayers(effect)).toHaveLength(0)
  expect(style(effect)).toMatchObject({
    borderTopLeftRadius: 0,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 0,
    overflow: 'hidden',
  })
  expect(style(effect).backgroundColor).toBeUndefined()
  await act(async () => tree.unmount())
})

test('same-style Android keeps the child press target directly on native blur and the solid fallback', async () => {
  const pressed = vi.fn()
  const { tree, find, style } = await loadSameStyle(
    blur,
    'light',
    'clear',
    (Glass, View) => (
      <Glass.Group>
        <Glass testID="surface" tint="color/50" interactive>
          <View accessibilityRole="button" accessibilityLabel="Save" onPress={pressed} />
        </Glass>
      </Glass.Group>
    )
  )
  try {
    const [effect] = find('BlurView')
    const [action] = hostChildren(effect)
    expect(effect.props.isInteractive).toBeUndefined()
    expect(hostChildren(effect)).toHaveLength(1)
    expect(action.props.accessibilityLabel).toBe('Save')
    await pressControl(action)
    await act(async () => a11y.change(true))
    const [solid] = find('BlurView')
    expect(solid).toBe(effect)
    expect(solid.props).toMatchObject({ intensity: 0, blurMethod: 'none' })
    const [mask, solidAction] = hostChildren(solid)
    expect(style(mask).pointerEvents).toBe('none')
    expect(solidAction).toBe(action)
    expect(solidAction.props.accessibilityLabel).toBe('Save')
    await pressControl(solidAction)
    expect(pressed).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => tree.unmount())
  }
})

test.each(materialCases)(
  'Android samples a sibling target with a themed $glassStyle material in $theme',
  async ({ theme, glassStyle, intensity }) => {
    const { tree, find, style, tintLayers } = await loadSameStyle(blur, theme, glassStyle)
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
    for (const view of [outer, inner]) {
      expect(tintLayers(view)).toHaveLength(0)
      expect(style(view).backgroundColor).toBeUndefined()
    }
    await act(async () => tree.unmount())
  }
)

test.each(themes)(
  'same-style Android draws the solid $theme surfaces when blur is unavailable or transparency is reduced',
  async ({ theme, surface, background }) => {
    const unavailable = await loadSameStyle({}, theme)
    expectSolidSurfaces(unavailable, surface, background)
    await act(async () => unavailable.tree.unmount())

    a11y.initial = true
    const reduced = await loadSameStyle(blur, theme)
    assertReducedGlass(reduced, surface, background)
    await act(async () => a11y.change(false))
    expect(reduced.find('BlurView')).toHaveLength(2)
    await act(async () => reduced.tree.unmount())
  }
)

test('GlassButton preserves the icon and label content in Android blur', async () => {
  const activate = vi.fn()
  const { tree, find } = await loadSameStyle(
    blur,
    'dark',
    'clear',
    async (_Glass, View) => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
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
    }
  )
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
    const screen = await loadSameStyle({ BlurView: 'BlurView' }, theme)
    try {
      expectSolidSurfaces(screen, surface, background)
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test('Android titled controls keep a minimum inset after token shorthands and logical overrides resolve', async () => {
  const screen = await loadSameStyle(blur, 'dark', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <>
        <GlassButton testID="plain" title="Pay" />
        <GlassButton
          testID="sort"
          filled
          compactHeight={30}
          title="Sort"
          {...{ px: '0' }}
        />
        <GlassButton testID="chip" filled title="Filters" {...{ px: '3' }} />
        <GlassButton
          testID="rtl"
          direction="rtl"
          title="دفع"
          paddingHorizontal={0}
          paddingEnd="3"
        />
        <GlassButton
          testID="custom"
          prominent
          title="Save"
          style={{ paddingLeft: 1, paddingRight: 23 }}
        />
        <GlassButton testID="icon" systemImage="bookmark" accessibilityLabel="Bookmark" />
      </>
    )
  })
  try {
    const { getTokenValue } = await import('@thestralui/core')
    const minimum = getTokenValue('2' as Token, 'space')
    const authored = getTokenValue('3' as Token, 'space')
    const face = (id: string) =>
      screen.style(
        [...screen.find('View'), ...screen.find('BlurView')].find(
          (node) => node.props.testID === id
        )!
      )
    for (const id of ['plain', 'sort']) {
      expect(face(id)).toMatchObject({ paddingLeft: minimum, paddingRight: minimum })
    }
    expect(face('chip')).toMatchObject({ paddingLeft: authored, paddingRight: authored })
    expect(face('rtl')).toMatchObject({ paddingEnd: authored, paddingRight: minimum })
    expect(face('custom')).toMatchObject({ paddingLeft: minimum, paddingRight: 23 })
    expect(face('icon').paddingLeft).toBeUndefined()
    expect(face('icon').paddingRight).toBeUndefined()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android regular Save keeps light text on a dark tonal surface while enabled', async () => {
  const screen = await loadSameStyle(
    { BlurView: 'BlurView' },
    'dark',
    'regular',
    async () => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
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

test('same-style Android below API 31 keeps a tonal surface when the Expo peer and media are present', async () => {
  const { Platform } = await import('react-native')
  const version = Platform.Version
  vi.stubGlobal('expo', { modules: { ...(globalThis as any).expo.modules } })
  Object.assign(Platform, { Version: 30 })
  try {
    const scene = await loadSameStyle(blur, 'dark')
    try {
      expect(scene.find('BlurTargetView')).toHaveLength(0)
      expectSolidSurfaces(scene, '#f6f6f6', '#000')
    } finally {
      await act(async () => scene.tree.unmount())
    }
  } finally {
    Object.assign(Platform, { Version: version })
    vi.unstubAllGlobals()
  }
})

test('Android prominent actions use one filled target with a sampling target present', async () => {
  const activate = vi.fn()
  const screen = await loadSameStyle(blur, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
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

test.each(themes)(
  'Android preserves the disabled ink and surface of a filled action in $theme',
  async ({ theme, surface, background }) => {
    const screen = await loadSameStyle(blur, theme, 'regular', async () => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
      return (
        <>
          <GlassButton
            prominent
            testID="submit"
            title="Submit"
            surface="background"
            foregroundColor="background"
            disabledForegroundColor="ink"
            disabled
          />
          <GlassButton
            filled
            testID="save"
            title="Save"
            surface="ink"
            foregroundColor="background"
            disabledForegroundColor="ink"
          />
          <GlassButton prominent title="More" testID="more" disabled />
        </>
      )
    })
    try {
      const face = (id: string) =>
        screen.find('View').find((node) => node.props.testID === id)!
      const title = (text: string) =>
        screen.find('Text').find((node) => node.props.children === text)!
      expect(screen.style(face('submit'))).toMatchObject({
        opacity: 1,
        backgroundColor: background,
      })
      expect(screen.style(title('Submit')).color).toBe(surface)
      expect(screen.style(title('Save')).color).toBe(background)
      expect(screen.style(face('more')).opacity).toBeLessThan(1)
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test.each(themes)(
  'Android composites disabled custom labels once over the whole $theme action',
  async ({ theme }) => {
    const screen = await loadSameStyle({}, theme, 'regular', async () => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
      const { Text } = await import('@thestralui/core')
      return (
        <>
          <GlassButton title="Unavailable" testID="regular" disabled>
            <Text color="ink">جميع الطاولات محجوزة</Text>
          </GlassButton>
          <GlassButton title="Book" testID="filled" filled disabled />
          <GlassButton title="Available" testID="active" />
        </>
      )
    })
    try {
      const face = (id: string) =>
        screen.find('View').find((node) => node.props.testID === id)!
      for (const id of ['regular', 'filled']) {
        expect(face(id).props.needsOffscreenAlphaCompositing).toBe(true)
        expect(screen.style(face(id)).opacity).toBeGreaterThanOrEqual(0.64)
        expect(screen.style(face(id)).opacity).toBeLessThan(1)
      }
      expect(face('active').props.needsOffscreenAlphaCompositing).toBeFalsy()
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test('a Material action exposes its new enabled state to accessibility after editing', async () => {
  const screen = await loadSameStyle(blur, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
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
  const screen = await loadSameStyle(blur, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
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

test('Android keeps enlarged labels inside the outline of a compact filled action', async () => {
  const screen = await loadSameStyle({}, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <GlassButton
        testID="family"
        title="Family friendly"
        compactHeight={30}
        borderWidth={1}
        borderColor="ink"
        filled
      />
    )
  })
  try {
    const action = screen.find('View').find((node) => node.props.testID === 'family')!
    const [layer, content] = hostChildren(action)
    const face = hostChildren(layer)[0]
    const inset = screen.style(content)
    const start = inset.paddingTop ?? inset.paddingVertical ?? 0
    const end = inset.paddingBottom ?? inset.paddingVertical ?? 0
    const outline = screen.style(face).borderTopWidth ?? screen.style(face).borderWidth
    expect(outline).toBe(1)
    expect(start).toBeGreaterThan(outline)
    expect(end).toBe(start)
    for (const line of [16, 28, 56, 16]) {
      const layout = { width: 160, height: line + start + end, x: 0, y: 0 }
      await act(async () => content.props.onLayout({ nativeEvent: { layout } }))
      expect(screen.style(face).height).toBe(Math.max(30, layout.height))
      expect(screen.style(action).minHeight).toBe(48)
    }
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test.each([undefined, 32])(
  'Android restores a filled highlight on interrupted contact at compact height %s',
  async (compactHeight) => {
    const activate = vi.fn()
    const screen = await loadSameStyle({}, 'light', 'regular', async () => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
      return (
        <GlassButton
          title="Pay"
          testID="pay"
          filled
          surface="background"
          highlightedTint="ink"
          compactHeight={compactHeight}
          onPress={activate}
        />
      )
    })
    try {
      const button = () => screen.find('View').find((n) => n.props.testID === 'pay')!
      const face = () =>
        compactHeight ? hostChildren(hostChildren(button())[0])[0] : button()
      const color = () => screen.style(face()).backgroundColor
      const idle = color()
      expect(idle).not.toBe('#141315')
      await act(async () => button().props.onResponderGrant(pressEvent()))
      expect(color()).toBe('#141315')
      expect(screen.style(button()).opacity ?? 1).toBe(1)
      if (compactHeight)
        expect(screen.style(button()).backgroundColor).toBe('transparent')
      await act(async () => button().props.onResponderTerminate(pressEvent()))
      expect(color()).toBe(idle)
      expect(activate).not.toHaveBeenCalled()
      await pressControl(button())
      expect(activate).toHaveBeenCalledOnce()
      expect(color()).toBe(idle)
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test.each(themes)(
  'Android shows a pressed state around compact icons on $theme materials',
  async ({ theme, surface }) => {
    const activate = vi.fn()
    const screen = await loadSameStyle(blur, theme, 'regular', async (_Glass, View) => {
      const { GlassButton } = await import('@thestralui/glass/same-style')
      return (
        <GlassButton
          testID="settings"
          shape="circle"
          compactHeight={44}
          foregroundColor="ink"
          accessibilityLabel="Settings"
          onPress={activate}
        >
          <View testID="glyph" />
        </GlassButton>
      )
    })
    try {
      const action = screen.find('View').find((node) => node.props.testID === 'settings')!
      const face = () => hostChildren(action)[0]
      for (const reduced of [false, true]) {
        if (reduced) await act(async () => a11y.change(true))
        const idle = screen.tintLayers(face()).length
        expect(idle).toBe(reduced ? 1 : 0)
        if (reduced)
          expect(face().props).toMatchObject({ intensity: 0, blurMethod: 'none' })
        await act(async () => action.props.onResponderGrant(pressEvent()))
        expect(screen.tintLayers(face())).toHaveLength(idle + 1)
        const state = screen.tintLayers(face())[idle]
        expect(screen.style(state)).toMatchObject({
          backgroundColor: surface,
          opacity: 0.1,
        })
        expect(state.props.pointerEvents ?? screen.style(state).pointerEvents).toBe(
          'none'
        )
        expect(screen.style(action).opacity ?? 1).toBe(1)
        expect(screen.style(face())).toMatchObject({
          width: 44,
          height: 44,
          overflow: 'hidden',
        })
        expect(hostChildren(face()).at(-1)?.props.testID).toBe('glyph')
        await act(async () => action.props.onResponderTerminate(pressEvent()))
        expect(screen.tintLayers(face())).toHaveLength(idle)
        expect(activate).not.toHaveBeenCalled()
      }
      await pressControl(action)
      expect(activate).toHaveBeenCalledOnce()
      expect(screen.tintLayers(face())).toHaveLength(1)
      expect(screen.style(screen.tintLayers(face())[0]).opacity).toBeUndefined()
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test('a compact icon respects an authored highlight and clears contact on disable', async () => {
  const activate = vi.fn()
  const screen = await loadSameStyle({}, 'light', 'regular', async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    const { useState } = await import('react')
    function Actions() {
      const [disabled, setDisabled] = useState(false)
      return (
        <>
          <GlassButton
            title="Edit"
            testID="edit"
            onPress={() => setDisabled(!disabled)}
          />
          <GlassButton
            testID="mark"
            shape="roundedRectangle"
            compactHeight={32}
            surface="background"
            highlightedTint="ink"
            disabled={disabled}
            accessibilityLabel="Mark"
            onPress={activate}
          >
            <View testID="glyph" />
          </GlassButton>
        </>
      )
    }
    return <Actions />
  })
  try {
    const action = screen.find('View').find((node) => node.props.testID === 'mark')!
    const edit = screen.find('View').find((node) => node.props.testID === 'edit')!
    const face = () => hostChildren(action)[0]
    const fill = () => screen.style(face()).backgroundColor
    expect(fill()).toBe('#fff')
    await act(async () => action.props.onResponderGrant(pressEvent()))
    expect(fill()).toBe('#141315')
    expect(screen.tintLayers(face())).toHaveLength(0)
    await pressControl(edit)
    expect(fill()).toBe('#fff')
    await pressControl(edit)
    expect(fill()).toBe('#fff')
    expect(activate).not.toHaveBeenCalled()
    await pressControl(action)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android keeps a compact circular material inside one full-size selection target', async () => {
  const activate = vi.fn()
  const screen = await loadSameStyle(blur, 'dark', 'regular', async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <GlassButton
        testID="follow"
        shape="circle"
        compactHeight={32}
        surface="ink"
        accessibilityLabel="Follow film"
        accessibilityState={{ selected: true }}
        onPress={activate}
      >
        <View testID="glyph" />
      </GlassButton>
    )
  })
  try {
    const action = screen.find('View').find((node) => node.props.testID === 'follow')!
    expect(screen.style(action)).toMatchObject({ minWidth: 48, minHeight: 48 })
    expect(action.props.accessibilityLabel).toBe('Follow film')
    expect(action.props.accessibilityState.selected).toBe(true)
    const [material] = screen.find('BlurView')
    expect(screen.style(material)).toMatchObject({ width: 32, height: 32 })
    expect(material.props.accessibilityLabel).toBeUndefined()
    expect(material.findByProps({ testID: 'glyph' })).toBeTruthy()
    await pressControl(action)
    await act(async () => a11y.change(true))
    const [solid] = screen.find('BlurView')
    expect(solid).toBe(material)
    expect(solid.props).toMatchObject({ intensity: 0, blurMethod: 'none' })
    expect(screen.style(solid)).toMatchObject({ height: 32, width: 32 })
    expect(screen.style(screen.tintLayers(solid)[0]).backgroundColor).toBe('#f6f6f6')
    await pressControl(action)
    expect(activate).toHaveBeenCalledTimes(2)
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android honors the window blur switch even when React Native reports no transparency preference', async () => {
  let changed!: (event: { reduced: boolean }) => void
  const remove = vi.fn()
  const addListener = vi.fn((name, listener) => {
    expect(name).toBe('transparencyChanged')
    changed = listener
    return { remove }
  })
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { isTransparencyReduced: () => true, addListener } },
  })
  try {
    const { tree, find } = await loadSameStyle(blur, 'light')
    try {
      expect(
        find('BlurView').map((n) => [
          n.props.intensity,
          n.props.blurMethod,
          n.props.blurTarget,
        ])
      ).toEqual([
        [0, 'none', undefined],
        [0, 'none', undefined],
      ])
      expect(addListener).toHaveBeenCalledOnce()
      await act(async () => changed({ reduced: false }))
      expect(find('BlurView').map((n) => n.props.intensity)).toEqual([80, 80])
      await act(async () => changed({ reduced: true }))
      expect(
        find('BlurView').map((n) => [
          n.props.intensity,
          n.props.blurMethod,
          n.props.blurTarget,
        ])
      ).toEqual([
        [0, 'none', undefined],
        [0, 'none', undefined],
      ])
    } finally {
      await act(async () => tree.unmount())
    }
    expect(remove).toHaveBeenCalledOnce()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('Android uses an explicit material highlight without fading the title over artwork', async () => {
  const activate = vi.fn()
  const down = vi.fn()
  const up = vi.fn()
  const screen = await loadSameStyle({}, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <GlassButton
        title="Photos"
        testID="over-art"
        surface="background"
        highlightedTint="ink"
        {...{ onPressIn: down, onPressOut: up }}
        onPress={activate}
      />
    )
  })
  try {
    const button = () => screen.find('View').find((n) => n.props.testID === 'over-art')!
    const style = () => screen.style(button())
    const idle = style().backgroundColor
    expect(idle).not.toBe('#141315')
    await act(async () => button().props.onResponderGrant(pressEvent()))
    expect(style().backgroundColor).toBe('#141315')
    expect(style().opacity ?? 1).toBe(1)
    await act(async () => button().props.onResponderTerminate(pressEvent()))
    expect(style().backgroundColor).toBe(idle)
    expect(activate).not.toHaveBeenCalled()
    expect(down).toHaveBeenCalledOnce()
    expect(up).toHaveBeenCalledOnce()
    await pressControl(button())
    expect(activate).toHaveBeenCalledOnce()
    expect(style().backgroundColor).toBe(idle)
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('a compact rectangular bookmark keeps a single 48 dp Android press target', async () => {
  const activate = vi.fn()
  const screen = await loadSameStyle(blur, 'dark', 'regular', async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <GlassButton
        testID="bookmark"
        shape="roundedRectangle"
        compactHeight={32}
        surface="ink"
        accessibilityLabel="Bookmark"
        onPress={activate}
      >
        <View testID="mark" />
      </GlassButton>
    )
  })
  try {
    const action = screen.find('View').find((n) => n.props.testID === 'bookmark')!
    expect(screen.style(action)).toMatchObject({ minWidth: 48, minHeight: 48 })
    const [material] = screen.find('BlurView')
    expect(screen.style(material)).toMatchObject({ width: 32, height: 32 })
    expect(material.findByProps({ testID: 'mark' })).toBeTruthy()
    await pressControl(action)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('a compact Android title keeps its material and contrast through press and release', async () => {
  const activate = vi.fn()
  const screen = await loadSameStyle({}, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <GlassButton
        testID="gallery"
        title="Gallery"
        compactHeight={32}
        surface="background"
        highlightedTint="ink"
        onPress={activate}
      />
    )
  })
  try {
    const action = screen.find('View').find((n) => n.props.testID === 'gallery')!
    expect(screen.style(action)).toMatchObject({ minWidth: 48, minHeight: 48 })
    const face = () => screen.find('View').find((n) => screen.style(n).minHeight === 32)!
    expect(
      face().findAll((node) => node.children.includes('Gallery')).length
    ).toBeGreaterThan(0)
    // In an auto-width result row the action must leave room for its siblings.
    expect(screen.style(face()).flexGrow ?? 0).toBe(0)
    const idle = screen.style(face()).backgroundColor
    await act(async () => action.props.onResponderGrant(pressEvent()))
    expect(screen.style(face()).backgroundColor).toBe('#141315')
    expect(screen.style(action).opacity ?? 1).toBe(1)
    await act(async () => action.props.onResponderRelease(pressEvent()))
    expect(screen.style(face()).backgroundColor).toBe(idle)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test.each(['solid', 'blur'])(
  'Android secondary actions keep a Material touch target on %s surfaces',
  async (surface) => {
    const activate = vi.fn()
    const screen = await loadSameStyle(
      surface === 'blur' ? blur : {},
      'light',
      'regular',
      async (Glass, View) => {
        const { GlassButton } = await import('@thestralui/glass/same-style')
        return (
          <Glass.Group>
            <GlassButton testID="details" title="Details" onPress={activate} />
            <GlassButton
              testID="check"
              accessibilityLabel="Done"
              shape="circle"
              onPress={activate}
            >
              <View testID="mark" />
            </GlassButton>
          </Glass.Group>
        )
      }
    )
    try {
      for (const id of ['details', 'check']) {
        const action = [...screen.find('View'), ...screen.find('BlurView')].find(
          (node) => node.props.testID === id
        )!
        expect(screen.style(action)).toMatchObject({ minWidth: 48, minHeight: 48 })
        await pressControl(action)
      }
      expect(activate).toHaveBeenCalledTimes(2)
    } finally {
      await act(async () => screen.tree.unmount())
    }
  }
)

test.each(['bookmark', 'row'])(
  'a held Android menu consumes the %s release and leaves later taps available',
  async (target) => {
    const toggle = vi.fn(),
      share = vi.fn()
    const { tree } = await loadSameStyle({}, 'light', 'regular', async (_Glass, View) => {
      const { ContextMenu, GlassButton } = await import('@thestralui/glass/same-style')
      const { PortalProvider } = await import('@thestralui/portal')
      return (
        <PortalProvider shouldAddRootHost>
          <ContextMenu
            testID="photo"
            items={[{ id: 'share', title: 'Share', onPress: share }]}
          >
            {target === 'row' ? (
              <View>
                <View testID="row" role="button" onPress={toggle}>
                  <View testID="photo-thumbnail" />
                </View>
              </View>
            ) : (
              <GlassButton
                testID="bookmark"
                compactHeight={32}
                shape="roundedRectangle"
                accessibilityLabel="Save"
                onPress={toggle}
              >
                <View testID="mark" />
              </GlassButton>
            )}
          </ContextMenu>
        </PortalProvider>
      )
    })
    const host = (id: string) =>
      tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
    const child = () => host(target).props
    const parent = () => host('photo').props
    const down = () => {
      parent().onTouchStart(pressEvent())
      child().onResponderGrant(pressEvent())
    }
    const up = () => {
      parent().onTouchEnd(pressEvent())
      child().onResponderRelease(pressEvent())
    }
    vi.useFakeTimers()
    try {
      await act(async () => {
        down()
        vi.advanceTimersByTime(550)
      })
      expect(!!host('share')).toBe(true)
      await act(async () => up())
      expect(toggle).not.toHaveBeenCalled()
      const item = tree.root.findAll(
        (n) => n.props.testID === 'share' && n.props.onPress
      )[0]
      await act(async () => item.props.onPress())
      expect(share).toHaveBeenCalledOnce()
      await act(async () => child().onClick(pressEvent()))
      expect(toggle).toHaveBeenCalledOnce()
      await act(async () => {
        down()
        up()
      })
      expect(toggle).toHaveBeenCalledTimes(2)
      for (const kind of ['move', 'cancel']) {
        await act(async () => {
          down()
          if (kind === 'move') parent().onTouchMove(pressEvent(80, 80))
          else parent().onTouchCancel(pressEvent())
          child().onResponderTerminate(pressEvent())
          vi.advanceTimersByTime(600)
        })
        expect(!!host('share')).toBe(false)
        expect(toggle).toHaveBeenCalledTimes(2)
      }
    } finally {
      await act(async () => tree.unmount())
      vi.useRealTimers()
    }
  }
)

test.each(['timer', 'release'])(
  'an open Android context menu consumes a later child hold from the %s',
  async (delivery) => {
    const hold = vi.fn()
    const tap = vi.fn()
    const share = vi.fn()
    const { tree } = await loadSameStyle({}, 'light', 'regular', async (_Glass, View) => {
      const { ContextMenu } = await import('@thestralui/glass/same-style')
      const { PortalProvider } = await import('@thestralui/portal')
      return (
        <PortalProvider shouldAddRootHost>
          <ContextMenu
            testID="photo"
            items={[{ id: 'share', title: 'Share', onPress: share }]}
          >
            <View testID="row" delayLongPress={650} onLongPress={hold} onPress={tap} />
          </ContextMenu>
        </PortalProvider>
      )
    })
    const host = (id: string) =>
      tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
        ?.props
    vi.useFakeTimers()
    try {
      const down = pressEvent()
      await act(async () => {
        host('photo').onTouchStart(down)
        host('row').onResponderGrant(down)
        vi.advanceTimersByTime(550)
      })
      expect(host('share')).toBeDefined()
      await act(async () => {
        // UP can report the full duration before the JS timer runs.
        if (delivery === 'timer') vi.advanceTimersByTime(150)
        const up = pressEvent()
        up.nativeEvent.touches = []
        up.nativeEvent.timestamp = down.nativeEvent.timestamp + 700
        host('photo').onTouchEnd(up)
        host('row').onResponderRelease(up)
        vi.advanceTimersByTime(200)
      })
      expect(hold).not.toHaveBeenCalled()
      expect(tap).not.toHaveBeenCalled()
      const action = tree.root.findAll(
        (n) => n.props.testID === 'share' && n.props.onPress
      )[0]
      await act(async () => action.props.onPress())
      expect(share).toHaveBeenCalledOnce()

      await act(async () => {
        host('photo').onTouchStart(pressEvent())
        host('row').onResponderGrant(pressEvent())
        host('photo').onTouchCancel(pressEvent())
        host('row').onResponderTerminate(pressEvent())
        vi.advanceTimersByTime(700)
      })
      expect(hold).not.toHaveBeenCalled()
      expect(host('share')).toBeUndefined()
      await act(async () => {
        host('photo').onTouchStart(pressEvent())
        host('row').onResponderGrant(pressEvent())
        // A 9 dp move cancels the menu's 8 dp hold but stays inside the
        // child's 10 dp Pressability limit. Its own hold is still live.
        const move = pressEvent(19, 10)
        host('photo').onTouchMove(move)
        host('row').onResponderMove(move)
        vi.advanceTimersByTime(700)
        host('photo').onTouchEnd(pressEvent())
        host('row').onResponderRelease(pressEvent())
      })
      expect(hold).toHaveBeenCalledOnce()
      expect(tap).not.toHaveBeenCalled()
      expect(host('share')).toBeUndefined()
    } finally {
      await act(async () => tree.unmount())
      vi.useRealTimers()
    }
  }
)

test.each(['solid', 'blur'])(
  'a %s rectangular icon keeps its authored face inside the Android action',
  async (surface) => {
    const activate = vi.fn()
    const scene = await loadSameStyle(
      surface === 'blur' ? blur : {},
      'light',
      'regular',
      async (_Glass, View) => {
        const { GlassButton } = await import('@thestralui/glass/same-style')
        return (
          <GlassButton
            testID="directions"
            shape="roundedRectangle"
            compactWidth={48}
            compactHeight={40}
            accessibilityLabel="Directions"
            onPress={activate}
          >
            <View testID="route" />
          </GlassButton>
        )
      }
    )
    try {
      const action = scene.find('View').find((n) => n.props.testID === 'directions')!
      expect(scene.style(action)).toMatchObject({ minWidth: 48, minHeight: 48 })
      const face = scene
        .find(surface === 'blur' ? 'BlurView' : 'View')
        .find((n) => scene.style(n).height === 40)!
      expect(scene.style(face)).toMatchObject({ width: 48, height: 40 })
      expect(face.findByProps({ testID: 'route' })).toBeTruthy()
      await pressControl(action)
      expect(activate).toHaveBeenCalledOnce()
    } finally {
      await act(async () => scene.tree.unmount())
    }
  }
)

test('a rectangular Android title reserves its authored width and can grow to fit translations', async () => {
  const scene = await loadSameStyle({}, 'light', 'regular', async () => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <GlassButton
        title="Visited?"
        testID="visited"
        shape="roundedRectangle"
        compactWidth={113}
        compactHeight={40}
        onPress={vi.fn()}
      />
    )
  })
  try {
    const action = scene.find('View').find((n) => n.props.testID === 'visited')!
    const face = scene.find('View').find((n) => scene.style(n).minHeight === 40)!
    expect(scene.style(action).minHeight).toBe(48)
    expect(scene.style(face).minWidth).toBe(113)
    expect(scene.style(face).width).toBeUndefined()
    expect(
      face.findAll((node) => node.children.includes('Visited?')).length
    ).toBeGreaterThan(0)
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('an Android circular action can share its row height without stretching its face', async () => {
  const activate = vi.fn()
  const screen = await loadSameStyle(blur, 'dark', 'regular', async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <View flexDirection="row" alignItems="center" flexWrap="wrap">
        <View minHeight={56} />
        <GlassButton
          testID="row-icon"
          shape="circle"
          width={48}
          height={48}
          matchRowHeight
          accessibilityLabel="Follow"
          onPress={activate}
        >
          <View testID="mark" />
        </GlassButton>
      </View>
    )
  })
  try {
    const [action] = screen.find('View').filter((n) => n.props.testID === 'row-icon')
    expect(screen.style(action)).toMatchObject({
      width: 48,
      minHeight: 48,
      alignSelf: 'stretch',
      alignItems: 'center',
      justifyContent: 'center',
    })
    expect(screen.style(action).height).toBeUndefined()
    const [face] = screen.find('BlurView')
    expect(screen.style(face)).toMatchObject({ width: 48, height: 48 })
    expect(face.props.accessible).toBe(false)
    expect(face.findByProps({ testID: 'mark' })).toBeTruthy()
    await pressControl(action)
    expect(activate).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android reserves the compact rectangular icon width beside a wrapping RTL title', async () => {
  const screen = await loadSameStyle(blur, 'light', 'regular', async (_Glass, View) => {
    const { GlassButton } = await import('@thestralui/glass/same-style')
    return (
      <View direction="rtl" flexDirection="row" alignItems="flex-start">
        <View flex={1} minWidth={0} height={112} />
        <GlassButton
          testID="interest"
          shape="roundedRectangle"
          width={44}
          height={44}
          minWidth={48}
          minHeight={48}
          compactHeight={32}
          surface="ink"
          accessibilityLabel="تحمّس للفيلم"
        >
          <View testID="flame" width={20} height={20} />
        </GlassButton>
      </View>
    )
  })
  try {
    const action = screen.find('View').find((node) => node.props.testID === 'interest')!
    expect(screen.style(action)).toMatchObject({ minWidth: 48, minHeight: 48 })
    for (const reduced of [false, true]) {
      if (reduced) await act(async () => a11y.change(true))
      const material = screen
        .find('BlurView')
        .find((node) => screen.style(node).height === 32)!
      expect(screen.style(material)).toMatchObject({ width: 32, minWidth: 32 })
      expect(screen.style(material).maxWidth).toBeUndefined()
      expect(material.findByProps({ testID: 'flame' })).toBeTruthy()
    }
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test.each([
  'parent-first',
  'child-first',
  'shorter-child',
  'longer-child',
  'edge-child',
  'queued-short-child',
  'sibling-contact',
  'termination',
  'two-finger',
  'replacement',
  'excursion',
  'cancel',
] as const)(
  'the Android context menu and its trigger resolve one contact once (%s)',
  async (delivery) => {
    const tap = vi.fn()
    const hold = vi.fn()
    const { tree } = await loadSameStyle({}, 'light', 'regular', async (_, View) => {
      const { ContextMenu } = await import('@thestralui/glass/same-style')
      const { PortalProvider } = await import('@thestralui/portal')
      return (
        <PortalProvider shouldAddRootHost>
          <ContextMenu
            testID="record"
            items={[{ id: 'choices', title: 'Options', onPress: vi.fn() }]}
          >
            <View
              testID="nested"
              onPress={tap}
              onLongPress={delivery.endsWith('-child') ? hold : undefined}
              delayLongPress={
                delivery === 'shorter-child' || delivery === 'queued-short-child'
                  ? 250
                  : 650
              }
            />
          </ContextMenu>
        </PortalProvider>
      )
    })
    const host = (id: string) =>
      tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
        ?.props
    vi.useFakeTimers()
    try {
      const down = pressEvent()
      const up = delivery === 'edge-child' ? pressEvent(19, 10) : pressEvent()
      up.nativeEvent.timestamp = down.nativeEvent.timestamp + 730
      up.nativeEvent.touches = []
      await act(async () => {
        host('record').onTouchStart(down)
        host('nested').onResponderGrant(down)
        if (delivery === 'two-finger' || delivery === 'replacement') {
          const move = pressEvent()
          if (delivery === 'two-finger')
            move.nativeEvent.touches.push({ pageX: 40, pageY: 50 })
          else Object.assign(move.nativeEvent, { identifier: 1 })
          host('record').onTouchMove(move)
          host('nested').onResponderMove(move)
          vi.advanceTimersByTime(730)
        }
        if (delivery === 'sibling-contact') {
          const second = pressEvent()
          second.nativeEvent.touches.push({ pageX: 220, pageY: 50 })
          host('nested').onResponderStart(second)
          vi.advanceTimersByTime(730)
        }
        if (delivery === 'termination') {
          host('nested').onResponderTerminate(up)
          vi.advanceTimersByTime(730)
          host('record').onTouchEnd(up)
          return
        }
        if (delivery === 'excursion') host('record').onTouchMove(pressEvent(30, 30))
        if (delivery === 'cancel') {
          host('record').onTouchCancel(up)
          host('nested').onResponderTerminate(up)
          vi.advanceTimersByTime(730)
          return
        }
        if (delivery === 'shorter-child') vi.advanceTimersByTime(730)
        const parentFirst =
          delivery === 'parent-first' || delivery === 'queued-short-child'
        if (parentFirst) host('record').onTouchEnd(up)
        host('nested').onResponderRelease(up)
        if (!parentFirst) host('record').onTouchEnd(up)
        vi.advanceTimersByTime(800)
      })
      expect(tap).toHaveBeenCalledTimes(delivery === 'excursion' ? 1 : 0)
      expect(hold).toHaveBeenCalledTimes(
        ['shorter-child', 'edge-child', 'queued-short-child'].includes(delivery) ? 1 : 0
      )
      if (hold.mock.calls.length) expect(hold.mock.calls[0][0]).toBe(down)
      expect(!!host('choices')).toBe(
        ['parent-first', 'child-first', 'longer-child'].includes(delivery)
      )
    } finally {
      await act(async () => tree.unmount())
      vi.useRealTimers()
    }
  }
)

test('the Android menu respects the child delay captured on grant', async () => {
  const hold = vi.fn()
  let change!: (ms: number) => void
  const { tree } = await loadSameStyle({}, 'light', 'regular', async (_, View) => {
    const { ContextMenu } = await import('@thestralui/glass/same-style')
    const { PortalProvider } = await import('@thestralui/portal')
    function Child() {
      const [ms, setMs] = useState(250)
      useLayoutEffect(() => {
        change = setMs
      }, [])
      return (
        <View testID="row" delayLongPress={ms} onPress={vi.fn()} onLongPress={hold} />
      )
    }
    return (
      <PortalProvider shouldAddRootHost>
        <ContextMenu
          testID="outer"
          items={[{ id: 'options', title: 'Options', onPress: vi.fn() }]}
        >
          <Child />
        </ContextMenu>
      </PortalProvider>
    )
  })
  const host = (id: string) =>
    tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
      ?.props
  vi.useFakeTimers()
  try {
    const down = pressEvent()
    await act(async () => {
      host('outer').onTouchStart(down)
      host('row').onResponderGrant(down)
      vi.advanceTimersByTime(100)
      change(650)
    })
    await act(async () => {
      vi.advanceTimersByTime(160)
    })
    expect(hold).toHaveBeenCalledOnce()
    await act(async () => {
      vi.advanceTimersByTime(500)
    })
    expect(host('options')).toBeUndefined()
  } finally {
    await act(async () => tree.unmount())
    vi.useRealTimers()
  }
})

test.each(['timer', 'queued'])(
  'nested Android menus have a single owner for the %s hold',
  async (delivery) => {
    const { tree } = await loadSameStyle({}, 'light', 'regular', async (_, View) => {
      const { ContextMenu, EditMenu } = await import('@thestralui/glass/same-style')
      const { PortalProvider } = await import('@thestralui/portal')
      return (
        <PortalProvider shouldAddRootHost>
          <ContextMenu
            testID="outer"
            items={[{ id: 'share', title: 'Share', onPress: vi.fn() }]}
          >
            <EditMenu
              testID="inner"
              selectedText="Selected"
              items={[{ id: 'edit', title: 'Edit', onPress: vi.fn() }]}
            >
              <View testID="row" />
            </EditMenu>
          </ContextMenu>
        </PortalProvider>
      )
    })
    const host = (id: string) =>
      tree.root.findAll((n) => typeof n.type === 'string' && n.props.testID === id)[0]
        ?.props
    vi.useFakeTimers()
    try {
      const down = pressEvent()
      const up = pressEvent()
      up.nativeEvent.timestamp = down.nativeEvent.timestamp + 730
      up.nativeEvent.touches = []
      await act(async () => {
        host('inner').onTouchStart(down)
        host('outer').onTouchStart(down)
        if (delivery === 'timer') vi.advanceTimersByTime(730)
        host('inner').onTouchEnd(up)
        host('outer').onTouchEnd(up)
      })
      expect(host('edit')).toBeDefined()
      expect(host('share')).toBeUndefined()
    } finally {
      await act(async () => tree.unmount())
      vi.useRealTimers()
    }
  }
)

test('Material buttons and filter chips keep platform layout, symbols and native menu actions', async () => {
  const change = vi.fn()
  const press = vi.fn()
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const screen = await loadGlass(
    { NativeButton: 'MaterialActionView' },
    'dark',
    'regular',
    async () => {
      const { GlassButton, PopUpButton, SystemFilterChip } =
        await import('@thestralui/glass/action')
      return (
        <>
          <GlassButton
            testID="add"
            title="Add"
            systemImage="plus"
            onPress={press}
            width={120}
          />
          <SystemFilterChip title="All" disclosure onPress={press} />
          <PopUpButton
            value="train"
            options={[
              { value: 'walk', title: 'Walk', systemImage: 'figure.walk' },
              { value: 'train', title: 'Train', systemImage: 'tram' },
            ]}
            onValueChange={change}
          />
        </>
      )
    }
  )
  try {
    const [button, chip, menu] = screen.find('MaterialActionView')
    expect(button.props.configuration).toMatchObject({
      title: 'Add',
      dark: true,
      systemImage: 'plus',
    })
    expect(button.children).toHaveLength(0)
    expect(screen.style(button).width).toBe(120)
    await act(async () => button.props.onActivate())
    expect(press).toHaveBeenCalledOnce()
    expect(chip.props.configuration).toMatchObject({
      filterChip: true,
      systemImage: 'chevron.down',
      imagePlacement: 'trailing',
    })
    expect(menu.props.configuration).toMatchObject({ single: true, title: 'Train' })
    const [walk, train] = JSON.parse(menu.props.menuItems)
    expect(walk).toMatchObject({
      title: 'Walk',
      systemImage: 'figure.walk',
      state: 'off',
    })
    expect(train).toMatchObject({ title: 'Train', systemImage: 'tram', state: 'on' })
    await act(async () => menu.props.onMenuAction({ nativeEvent: { id: walk.id } }))
    expect(change).toHaveBeenCalledWith('walk')
  } finally {
    vi.unstubAllGlobals()
    await act(async () => screen.tree.unmount())
  }
})

test('native context and edit menus keep their localized hold labels and primary commands', async () => {
  vi.doMock('../glass/dist/esm/materialControls.native.js', () => ({
    materialControl: (name: string) =>
      name === 'MaterialInteractionView' ? name : undefined,
  }))
  vi.stubGlobal('expo', { modules: { ThestralMaterialControls: {} } })
  const open = vi.fn()
  const screen = await loadGlass({}, 'light', 'regular', async (_Glass, View) => {
    const { ContextMenu, EditMenu } = await import('@thestralui/glass/action')
    return (
      <>
        <ContextMenu
          items={[]}
          accessibilityLabel="Station actions"
          onCommit={open}
          commitLabel="Open station"
        >
          <View testID="station" />
        </ContextMenu>
        <EditMenu items={[]} selectedText="Central Station">
          <View testID="text" />
        </EditMenu>
      </>
    )
  })
  try {
    const [context, edit] = screen.find('MaterialInteractionView')
    expect(context.props).toMatchObject({
      accessibilityLabel: 'Station actions',
      accessible: true,
      importantForAccessibility: 'yes',
    })
    expect(edit.props.accessibilityLabel).toBe('Central Station')
    const [command] = JSON.parse(context.props.menuItems)
    expect(command.title).toBe('Open station')
    await act(async () => context.props.onMenuAction({ nativeEvent: { id: command.id } }))
    expect(open).toHaveBeenCalledOnce()
  } finally {
    await act(async () => screen.tree.unmount())

    vi.unstubAllGlobals()
  }
})

test('an elevated Material card keeps the backdrop and foreground labels separate', async () => {
  const screen = await loadGlass(blur, 'dark', 'regular', (Glass, View) => (
    <Glass testID="outer" glassStyle="regular" borderRadius={16} alignItems="center">
      <View testID="label" />
    </Glass>
  ))
  try {
    const layer = () => screen.find('MaterialSurfaceView')[0]
    expect(layer().props).toMatchObject({
      pointerEvents: 'none',
      dark: true,
      elevated: true,
    })
    const [backdrop] = screen.find('MaterialBackdropView')
    expect(backdrop.props.dark).toBe(true)
    expect(backdrop.findByProps({ testID: 'background-media' })).toBeTruthy()
    expect(layer().props.blurTag).toBeUndefined()
    expect(layer().props.intensity).toBeUndefined()
    expect(layer().children).toHaveLength(0)
    expect(hostChildren(screen.frame()).map((node) => node.props.testID)).toEqual([
      undefined,
      'label',
    ])
    expect(screen.find('BlurView')).toHaveLength(0)
    expect(screen.tintLayers(screen.frame())).toHaveLength(0)
    await act(async () => a11y.change(true))
    expect(layer().props.blurTag).toBeUndefined()
    expect(layer().props.dark).toBe(true)
    expect(layer().props.elevated).toBe(true)
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Material card tone follows the local appearance independently of its backdrop', async () => {
  const screen = await loadGlass(blur, 'light', 'regular', (Glass) => (
    <Glass.Group>
      <Glass />
      <Glass glassStyle="clear" materialAppearance="dark" />
    </Glass.Group>
  ))
  try {
    const [elevated, filled] = screen.find('MaterialSurfaceView')
    expect(screen.find('MaterialBackdropView')[0].props.dark).toBe(false)
    expect(elevated.props).toMatchObject({ dark: false, elevated: true })
    expect(filled.props).toMatchObject({ dark: true, elevated: false })
    for (const card of [elevated, filled]) {
      expect(card.props.blurTag).toBeUndefined()
      expect(card.props.intensity).toBeUndefined()
    }
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Material cards receive a live fallback, tint and fitted physical corners', async () => {
  const screen = await loadGlass(undefined, 'light', 'regular', (Glass) => (
    <Glass
      width={100}
      height={30}
      direction="rtl"
      borderTopStartRadius={40}
      borderBottomEndRadius={10}
      tint="ink"
      opaqueTint="The poster is behind the title"
      surface="background"
    />
  ))
  try {
    const card = screen.find('MaterialSurfaceView')[0]
    expect(card.props).toMatchObject({
      tintColor: 0xff141315 | 0,
      surfaceColor: -1,
      reduced: false,
      materialCorners: [0, 30, 0, 7.5],
    })
    await act(async () => a11y.change(true))
    expect(card.props.reduced).toBe(true)
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('Android sends the tint to the blur drawable and keeps controls as direct children', async () => {
  const screen = await loadSameStyle(blur, 'light', 'regular', (Glass, View) => (
    <Glass tint="ink" opaqueTint="Opaque artwork">
      <View testID="tap" />
    </Glass>
  ))
  try {
    const effect = screen.find('BlurView')[0]
    expect(effect.props.overlayColor).toBe(0xff141315 | 0)
    expect(hostChildren(effect).map((child) => child.props.testID)).toEqual(['tap'])
    await act(async () => a11y.change(true))
    expect(effect.props.overlayColor).toBeUndefined()
  } finally {
    await act(async () => screen.tree.unmount())
  }
})

test('default and variant Material buttons receive size, typography, shape, inks, and press policy', async () => {
  const scene = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    const props = {
      title: 'Read',
      shape: 'roundedRectangle',
      size: 'xs',
      typographyRole: 'footnote',
      compactHeight: 26,
      compactWidth: 70,
      foregroundColor: 'ink',
      disabledForegroundColor: 'background',
      highlightedTint: 'ink',
      delayPressIn: 32,
      delayPressOut: 85,
      pressRetentionOffset: { left: 4, right: 8, top: 12, bottom: 10 },
    } as const
    return (
      <>
        <GlassButton {...props} />
        <GlassButton {...props} disabled buttonVariant="filled" />
      </>
    )
  })
  try {
    const buttons = scene.find('MaterialActionView')
    expect(buttons).toHaveLength(2)
    for (const button of buttons) {
      expect(button.props.configuration).toMatchObject({
        controlShape: 'roundedRectangle',
        controlSize: 'xs',
        typography: { textStyle: 'footnote' },
        compactHeight: 26,
        compactWidth: 70,
        foregroundColor: 0xff141315 | 0,
        disabledForegroundColor: -1,
        highlightedTint: 0xff141315 | 0,
        delayPressIn: 32,
        delayPressOut: 85,
        pressRetentionOffset: { left: 4, right: 8, top: 12, bottom: 10 },
      })
    }
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

test('TalkBack actions and value belong to the named Material child on chips and buttons', async () => {
  const action = vi.fn()
  const scene = await loadGlass(undefined, 'light', undefined, async () => {
    const { GlassButton } = await import('@thestralui/glass/action')
    const props = {
      title: 'Read',
      accessibilityState: { selected: false, busy: false },
      accessibilityValue: { min: 0, max: 10, now: 1 },
      accessibilityActions: [{ name: 'mark', label: 'Bookmark' }],
      onAccessibilityAction: action,
    }
    return (
      <>
        <GlassButton
          {...props}
          aria-labelledby="title"
          aria-valuenow={4}
          aria-selected
          aria-checked="mixed"
          aria-busy
        />
        <GlassButton
          {...props}
          filterChip
          accessibilityLabelledBy="title"
          aria-valuenow={4}
          aria-selected
          aria-checked="mixed"
          aria-busy
        />
      </>
    )
  })
  try {
    const buttons = scene.find('MaterialActionView')
    expect(buttons).toHaveLength(2)
    for (const button of buttons) {
      expect(button.props.configuration).toMatchObject({
        labelledBy: ['title'],
        value: { min: 0, max: 10, now: 4 },
        selected: true,
        checked: 'mixed',
        busy: true,
        actions: [{ name: 'mark', label: 'Bookmark' }],
      })
      expect(button.props.accessibilityActions).toBeUndefined()
      const event = { nativeEvent: { actionName: 'mark' } }
      button.props.onControlAction(event)
      expect(action).toHaveBeenCalledWith(event)
    }
  } finally {
    await act(async () => scene.tree.unmount())
  }
})

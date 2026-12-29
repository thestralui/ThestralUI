import { afterEach, expect, test, vi } from 'vitest'
import { AccessibilityInfo, findNodeHandle } from 'react-native'

// React Native's legacy declarations use null for a detached host. The
// generated declarations use undefined. Exercise the bridge with each.
const nodeHandle = vi.hoisted(() =>
  vi.fn<(...args: Parameters<typeof findNodeHandle>) => number | null | undefined>()
)

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'android' },
  AccessibilityInfo: { sendAccessibilityEvent: vi.fn() },
  findNodeHandle: nodeHandle,
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

test('reader text keeps its origin when Android floors padding and rounds the frame', async () => {
  const { getMaterialTextFocusInset } = await import('thestralui/glass/native')
  for (const density of [1, 1.5, 2, 410 / 160, 420 / 160, 2.75, 3.5]) {
    const inset = getMaterialTextFocusInset(6, density)
    const pixels = Math.fround(Math.fround(inset) * density)
    expect(Math.floor(pixels)).toBe(Math.ceil(6 * density))
    expect(Math.floor(pixels)).toBe(Math.round(pixels))
    expect(pixels).toBeLessThan(8 * density)
    expect(getMaterialTextFocusInset(0, density)).toBe(0)
  }
  for (const density of [0, -1, NaN, Infinity, Number.MIN_VALUE]) {
    expect(getMaterialTextFocusInset(6, density)).toBe(6)
  }
})

test.each([true, false])(
  'reader reveal groups preserve independent actions with obsolete availability flag set to %s',
  async (available) => {
    vi.stubGlobal('expo', {
      modules: { ThestralMaterial: { readerGroupAvailable: available } },
    })
    vi.resetModules()
    await import('./configure')
    const { act, create } = await import('react-test-renderer')
    const { View } = await import('react-native')
    const { ReaderRevealGroup } =
      await import('@thestralui/ui/components/surfaces/card/card-interaction.native')
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(
          <ReaderRevealGroup>
            <View accessible testID="open" />
            <View accessible testID="pages" />
          </ReaderRevealGroup>
        )
      })
      const groups = tree.root.findAll(
        (node) => String(node.type) === 'MaterialReaderGroup'
      )
      expect(groups).toHaveLength(1)
      expect(groups[0].props).toMatchObject({ accessible: false, collapsable: false })
      expect(tree.root.findAllByType(View).map((view) => view.props.testID)).toEqual([
        'open',
        'pages',
      ])
      {
        expect(groups[0].props.revealFromStart).toBeUndefined()
        expect(groups[0].props.keepRowsVisible).toBeUndefined()
      }
      await act(async () => {
        tree.update(
          <ReaderRevealGroup revealFromStart>
            <View accessible testID="first" />
            <View accessible testID="last" />
          </ReaderRevealGroup>
        )
      })
      if (available) expect(groups[0].props.revealFromStart).toBe(true)
      await act(async () => {
        tree.update(
          <ReaderRevealGroup keepRowsVisible>
            <View accessible testID="first" />
            <View accessible testID="last" />
          </ReaderRevealGroup>
        )
      })
      {
        expect(groups[0].props.keepRowsVisible).toBe(true)
        expect(groups[0].props.revealFromStart).toBeUndefined()
      }
      expect(tree.root.findAllByType(View).map((view) => view.props.testID)).toEqual([
        'first',
        'last',
      ])
    } finally {
      vi.unstubAllGlobals()
      if (tree) await act(async () => tree.unmount())
    }
  }
)

test.each([2, 420 / 160])(
  'nested Material actions preserve the full reader target at density %s',
  async (density) => {
    vi.stubGlobal('expo', {
      modules: {
        ThestralMaterial: { readerGroupAvailable: true, inputsAvailable: true },
      },
    })
    vi.resetModules()
    vi.doMock('@thestralui/expo-modules/optional-view', () => ({
      optionalNativeView: (ready: boolean, module: string, name: string) =>
        ready && module === 'ThestralMaterial' ? name : undefined,
    }))
    vi.doMock('@thestralui/ui/styling/theme/useThemeName', async (load) => ({
      ...(await load<typeof import('@thestralui/ui/styling/theme/useThemeName')>()),
      useThemeScheme: () => 'dark',
    }))
    await import('./configure')
    const { PixelRatio } = await import('react-native')
    using ratio = vi.spyOn(PixelRatio, 'get')
    ratio.mockReturnValue(density)
    const { act, create } = await import('react-test-renderer')
    const { ReaderRevealGroup } =
      await import('@thestralui/ui/components/surfaces/card/card-interaction.native')
    const { SystemColorWell } =
      await import('@thestralui/ui/components/forms/color-well/system-color-well.native')
    const { SystemSlider } =
      await import('@thestralui/ui/components/forms/slider/system-slider.native')
    const { SystemStepper } =
      await import('@thestralui/ui/components/forms/stepper/system-stepper.native')
    let tree!: ReturnType<typeof create>
    try {
      const stepper = <SystemStepper label="Guests" value={2} onValueChange={vi.fn()} />
      await act(async () => {
        tree = create(
          <>
            <ReaderRevealGroup>
              <SystemSlider label="Radius" value={5} onValueChange={vi.fn()} />
              {stepper}
              <SystemColorWell label="Color" value="#123456" onValueChange={vi.fn()} />
            </ReaderRevealGroup>
            {stepper}
          </>
        )
      })
      const widgets = tree.root.findAll(
        (view) => String(view.type) === 'MaterialInputView'
      )
      expect(widgets).toHaveLength(4)
      const [slider, guests, color, outside] = widgets
      expect(outside.props.style[0].height).toBe(48)
      for (const field of [slider, guests, color]) {
        // A 4 dp gap after a 50 px label is 10.5 px at 420 dpi. The
        // nested origin rounds up while the available extent rounds down.
        const offset = 50 + 4 * density
        const exposed =
          Math.floor(offset + field.props.style[0].height * density) - Math.round(offset)
        expect(exposed).toBe(48 * density)
      }
      await act(async () => color.props.onInputSize({ nativeEvent: { height: 81.2 } }))
      expect(color.props.style[0].height).toBe(82)
    } finally {
      vi.doUnmock('@thestralui/ui/styling/theme/useThemeName')
      vi.doUnmock('@thestralui/expo-modules/optional-view')
      if (tree) await act(async () => tree.unmount())
    }
  }
)

test('reader moves use the Android accessibility action on a mounted target only', async () => {
  const request = vi.fn().mockResolvedValue(true)
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { requestReaderFocus: request } },
  })
  vi.resetModules()
  await import('./configure')
  const { requestReaderFocus } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const target = {} as Parameters<typeof requestReaderFocus>[0]
  nodeHandle
    .mockReturnValueOnce(17)
    .mockReturnValueOnce(null)
    .mockReturnValueOnce(undefined)
  requestReaderFocus(target)
  requestReaderFocus(target)
  requestReaderFocus(target)
  expect(nodeHandle).toHaveBeenCalledTimes(3)
  expect(request).toHaveBeenCalledExactlyOnceWith(17)
  expect(AccessibilityInfo.sendAccessibilityEvent).not.toHaveBeenCalled()
})

test('older Android hosts retain the focus announcement', async () => {
  vi.stubGlobal('expo', { modules: { ThestralMaterial: {} } })
  vi.resetModules()
  await import('./configure')
  const { requestReaderFocus } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const target = {} as Parameters<typeof requestReaderFocus>[0]
  requestReaderFocus(target)
  expect(AccessibilityInfo.sendAccessibilityEvent).toHaveBeenCalledWith(target, 'focus')
})

test('a changed Material selection reveals the latest committed control once without moving focus', async () => {
  const reveal = vi.fn().mockResolvedValue(true)
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { revealSelection: reveal } },
  })
  const pending = new Map<number, FrameRequestCallback>()
  let sequence = 0
  vi.resetModules()
  await import('./configure')
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++sequence, callback)
    return sequence
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id))
  const { useMaterialSelectionReveal } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const { act, create } = await import('react-test-renderer')
  const { View } = await import('react-native')
  function Options({ value }: { value?: string }) {
    const selected = useMaterialSelectionReveal(value)
    return <View ref={selected} key={value} testID={value} />
  }
  const target = { setNativeProps: vi.fn() }
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(<Options value="standard" />, {
        createNodeMock: ({ props }) =>
          (props as { testID?: string }).testID === 'large' ? target : null,
      })
    })
    expect(pending.size).toBe(0)
    await act(async () => tree.update(<Options value="small" />))
    await act(async () => tree.update(<Options value="large" />))
    expect(pending.size).toBe(1)
    vi.mocked(findNodeHandle).mockReturnValueOnce(23)
    for (const run of pending.values()) run(0)
    pending.clear()
    expect(findNodeHandle).toHaveBeenCalledExactlyOnceWith(target)
    expect(reveal).toHaveBeenCalledExactlyOnceWith(23)
    expect(AccessibilityInfo.sendAccessibilityEvent).not.toHaveBeenCalled()
    await act(async () => tree.update(<Options value="large" />))
    expect(pending.size).toBe(0)
    await act(async () => tree.update(<Options value="small" />))
    expect(pending.size).toBe(1)
  } finally {
    if (tree) await act(async () => tree.unmount())
  }
  expect(pending.size).toBe(0)
})

test('a reused swipe row names the current item and its localized action on Android', async () => {
  vi.stubGlobal('expo', { modules: { ThestralBehaviours: {} } })
  vi.resetModules()
  vi.doMock('@thestralui/expo-modules/optional-view', () => ({
    optionalNativeView: (ready: unknown, module: string, name: string) =>
      ready && module === 'ThestralBehaviours' ? name : undefined,
  }))
  await import('./configure')
  const { act, create } = await import('react-test-renderer')
  const { View } = await import('react-native')
  const { SwipeActionRow } =
    await import('@thestralui/ui/components/surfaces/card/card-interaction.native')
  const remove = vi.fn()
  const scene = (label: string, title: string) => (
    <SwipeActionRow
      label={label}
      action={{
        title,
        destructive: true,
        systemImage: 'trash',
        onPress: () => remove(label),
      }}
      fallback={() => <View accessible accessibilityLabel={title} />}
    >
      <View />
    </SwipeActionRow>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(scene('Saved place', 'Remove'))
    })
    const row = () => tree.root.find((node) => String(node.type) === 'SwipeActionView')
    expect(row().props).toMatchObject({
      title: 'Remove',
      rowLabel: 'Saved place',
      destructive: true,
      systemImage: 'trash',
    })
    await act(async () => tree.update(scene('مقهى', 'إزالة')))
    expect(row().props).toMatchObject({ title: 'إزالة', rowLabel: 'مقهى' })
    expect(row().findByType(View).props.accessibilityLabel).toBe('إزالة')
    await act(async () => row().props.onActivate())
    expect(remove.mock.calls).toEqual([['مقهى']])
  } finally {
    vi.doUnmock('@thestralui/expo-modules/optional-view')
    if (tree) await act(async () => tree.unmount())
  }
})

test('a pending Android swipe cannot remove a replacement or act after the row returns', async () => {
  vi.stubGlobal('expo', { modules: { ThestralBehaviours: {} } })
  vi.resetModules()
  vi.doMock('@thestralui/expo-modules/optional-view', () => ({
    optionalNativeView: (ready: unknown, module: string, name: string) =>
      ready && module === 'ThestralBehaviours' ? name : undefined,
  }))
  await import('./configure')
  const { act, create } = await import('react-test-renderer')
  const { View } = await import('react-native')
  const { SwipeActionRow } =
    await import('@thestralui/ui/components/surfaces/card/card-interaction.native')
  const events: string[] = []
  let open: (() => void) | undefined
  const scene = (id: string | undefined, value: string, label = 'Saved place') => (
    <SwipeActionRow
      testID={id}
      label={label}
      action={{ title: 'Remove', destructive: true, onPress: () => events.push(value) }}
      onOpen={() => events.push('open ' + value)}
      fallback={(handler) => {
        open = handler
        return <View />
      }}
    >
      <View />
    </SwipeActionRow>
  )
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(scene('a', 'first'))
    })
    const row = () => tree.root.find((node) => String(node.type) === 'SwipeActionView')
    const first = row()
    const queued = first.props.onActivate
    const tap = open
    first.props.onRowSwipe()
    await act(async () => tree.update(scene('b', 'second')))
    // Material posts dismissal after settling. The native tag routes that
    // event to the latest props if the host survived the list update.
    if (row() === first) row().props.onActivate()
    expect(events).toEqual([])
    expect(row() === first).toBe(false)
    await act(async () => tree.update(scene('a', 'returned')))
    queued()
    tap?.()
    expect(events).toEqual([])
    const current = row()
    const activate = current.props.onActivate
    await act(async () => tree.update(scene('a', 'current')))
    expect(row() === current).toBe(true)
    activate()
    open?.()
    expect(events).toEqual(['current', 'open current'])
    await act(async () => tree.update(scene(undefined, 'one', 'First place')))
    const anonymous = row()
    await act(async () => tree.update(scene(undefined, 'two', 'Second place')))
    expect(row() === anonymous).toBe(false)
  } finally {
    vi.doUnmock('@thestralui/expo-modules/optional-view')
    if (tree) await act(async () => tree.unmount())
  }
})

test('a long drag cannot activate its child and later reader clicks and taps still work', async () => {
  vi.stubGlobal('expo', { modules: { ThestralBehaviours: {} } })
  vi.resetModules()
  vi.doMock('@thestralui/expo-modules/optional-view', () => ({
    optionalNativeView: (ready: unknown, module: string, name: string) =>
      ready && module === 'ThestralBehaviours' ? name : undefined,
  }))
  await import('./configure')
  const { act, create } = await import('react-test-renderer')
  const { View } = await import('react-native')
  const { SwipeActionRow } =
    await import('@thestralui/ui/components/surfaces/card/card-interaction.native')
  const open = vi.fn()
  const remove = vi.fn()
  const time = vi.spyOn(Date, 'now').mockReturnValue(1000)
  let activate: (() => void) | undefined
  let tree!: ReturnType<typeof create>
  const event = (count: number) => ({
    nativeEvent: { touches: Array.from({ length: count }) },
  })
  try {
    await act(async () => {
      tree = create(
        <SwipeActionRow
          label="Saved place"
          action={{ title: 'Remove', destructive: true, onPress: remove }}
          onOpen={open}
          fallback={(press) => {
            activate = press
            return <View />
          }}
        >
          <View />
        </SwipeActionRow>
      )
    })
    const row = tree.root.find((node) => String(node.type) === 'SwipeActionView').props
    row.onTouchStartCapture(event(1))
    row.onRowSwipe()
    time.mockReturnValue(1750)
    row.onTouchEndCapture(event(0))
    activate?.()
    expect(open).not.toHaveBeenCalled()
    row.onActivate()
    expect(remove).toHaveBeenCalledTimes(1)
    await Promise.resolve()
    activate?.()
    expect(open).toHaveBeenCalledTimes(1)
    row.onTouchStartCapture(event(1))
    row.onTouchStartCapture(event(2))
    row.onTouchEndCapture(event(1))
    activate?.()
    expect(open).toHaveBeenCalledTimes(1)
    row.onTouchCancelCapture()
    row.onTouchStartCapture(event(1))
    row.onTouchEndCapture(event(0))
    activate?.()
    expect(open).toHaveBeenCalledTimes(2)
  } finally {
    time.mockRestore()
    vi.doUnmock('@thestralui/expo-modules/optional-view')
    if (tree) await act(async () => tree.unmount())
  }
})

test('a selection waits for its native layout and drops a superseded measurement', async () => {
  const reveal = vi.fn().mockResolvedValue(true)
  vi.stubGlobal('expo', {
    modules: { ThestralMaterial: { revealSelection: reveal } },
  })
  const frames: FrameRequestCallback[] = []
  vi.resetModules()
  await import('./configure')
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const { useMaterialSelectionReveal } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const { act, create } = await import('react-test-renderer')
  const { View } = await import('react-native')
  function Option({ value }: { value: string }) {
    return <View ref={useMaterialSelectionReveal(value)} key={value} />
  }
  const measurements: Array<() => void> = []
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(<Option value="first" />, {
        createNodeMock: () => ({ measure: (fn: () => void) => measurements.push(fn) }),
      })
    })
    vi.mocked(findNodeHandle).mockReturnValue(23)
    await act(async () => tree.update(<Option value="second" />))
    frames.shift()!(0)
    expect(reveal).not.toHaveBeenCalled()
    await act(async () => tree.update(<Option value="third" />))
    frames.shift()!(1)
    expect(measurements).toHaveLength(2)
    measurements[0]()
    expect(reveal).not.toHaveBeenCalled()
    measurements[1]()
    expect(reveal).toHaveBeenCalledExactlyOnceWith(23)
    expect(AccessibilityInfo.sendAccessibilityEvent).not.toHaveBeenCalled()
  } finally {
    vi.mocked(findNodeHandle).mockReset()
    if (tree) await act(async () => tree.unmount())
  }
})

test('an unmeasured selection follows its replacement host through the same reflow', async () => {
  const reveal = vi.fn().mockResolvedValue(true)
  vi.stubGlobal('expo', { modules: { ThestralMaterial: { revealSelection: reveal } } })
  const frames: FrameRequestCallback[] = []
  vi.resetModules()
  await import('./configure')
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => frames.push(fn))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const { useMaterialSelectionReveal } =
    await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
  const { act, create } = await import('react-test-renderer')
  const { View } = await import('react-native')
  function Option({ value, row }: { value: string; row: string }) {
    return <View key={row} ref={useMaterialSelectionReveal(value)} />
  }
  const measurements: Array<() => void> = []
  let tree!: ReturnType<typeof create>
  try {
    await act(async () => {
      tree = create(<Option value="system" row="first" />, {
        createNodeMock: () => ({ measure: (fn: () => void) => measurements.push(fn) }),
      })
    })
    await act(async () => tree.update(<Option value="large" row="first" />))
    frames.shift()!(0)
    expect(measurements).toHaveLength(1)
    await act(async () => tree.update(<Option value="large" row="wrapped" />))
    // The old host may never return its measurement after being removed.
    expect(frames).toHaveLength(1)
    frames.shift()!(1)
    expect(measurements).toHaveLength(2)
    measurements[0]()
    expect(reveal).not.toHaveBeenCalled()
    vi.mocked(findNodeHandle).mockReturnValueOnce(37)
    measurements[1]()
    expect(reveal).toHaveBeenCalledExactlyOnceWith(37)
    await act(async () => tree.update(<Option value="large" row="later" />))
    expect(frames).toHaveLength(0)
    expect(AccessibilityInfo.sendAccessibilityEvent).not.toHaveBeenCalled()
  } finally {
    if (tree) await act(async () => tree.unmount())
  }
})

test.each([true, false])(
  'Material reveal includes only mounted related choices with native context support set to %s',
  async (available) => {
    const single = vi.fn().mockResolvedValue(true)
    const group = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('expo', {
      modules: {
        ThestralMaterial: {
          revealSelection: single,
          revealSelectionWithContext: available ? group : undefined,
        },
      },
    })
    const frames: FrameRequestCallback[] = []
    vi.resetModules()
    await import('./configure')
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => frames.push(fn))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const { useMaterialSelectionReveal } =
      await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
    const { act, create } = await import('react-test-renderer')
    const { View } = await import('react-native')
    const { useRef } = await import('react')
    function Options({ value }: { value: string }) {
      const size = useRef<React.ElementRef<typeof View>>(null)
      const mode = useRef<React.ElementRef<typeof View>>(null)
      const locale = useMaterialSelectionReveal(value, [size, { current: null }, mode])
      return (
        <>
          <View ref={mode} />
          <View ref={locale} />
          <View ref={size} />
        </>
      )
    }
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(<Options value="fr" />, { createNodeMock: () => ({}) })
      })
      await act(async () => tree.update(<Options value="ar" />))
      await act(async () => tree.update(<Options value="ar" />))
      expect(frames).toHaveLength(1)
      vi.mocked(findNodeHandle)
        .mockReturnValueOnce(31)
        .mockReturnValueOnce(32)
        .mockReturnValueOnce(30)
      frames[0](0)
      if (available) {
        expect(group).toHaveBeenCalledExactlyOnceWith(31, [32, 30])
        expect(single).not.toHaveBeenCalled()
      } else {
        expect(single).toHaveBeenCalledExactlyOnceWith(31)
        expect(group).not.toHaveBeenCalled()
      }
    } finally {
      vi.mocked(findNodeHandle).mockReset()
      if (tree) await act(async () => tree.unmount())
    }
  }
)

test.each([50, 1000])(
  'selection can resume after a short host gap but expires before a later page at %i ms',
  async (gap) => {
    let now = 0
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now)
    const reveal = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('expo', { modules: { ThestralMaterial: { revealSelection: reveal } } })
    const frames: FrameRequestCallback[] = []
    vi.resetModules()
    await import('./configure')
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => frames.push(fn))
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const { useMaterialSelectionReveal } =
      await import('@thestralui/ui/components/surfaces/glass/system-appearance.native')
    const { act, create } = await import('react-test-renderer')
    const { View } = await import('react-native')
    function Option({ value, mounted = true }: { value: string; mounted?: boolean }) {
      const ref = useMaterialSelectionReveal(value)
      return mounted ? <View ref={ref} /> : null
    }
    const measurements: Array<() => void> = []
    let tree!: ReturnType<typeof create>
    try {
      await act(async () => {
        tree = create(<Option value="en" />, {
          createNodeMock: () => ({ measure: (fn: () => void) => measurements.push(fn) }),
        })
      })
      await act(async () => tree.update(<Option value="ar" />))
      frames.shift()!(0)
      await act(async () => tree.update(<Option value="ar" mounted={false} />))
      frames.shift()!(1)
      measurements[0]()
      expect(reveal).not.toHaveBeenCalled()
      expect(frames).toHaveLength(0)
      now += gap
      await act(async () => tree.update(<Option value="ar" />))
      if (gap === 1000) {
        expect(frames).toHaveLength(0)
        expect(reveal).not.toHaveBeenCalled()
        return
      }
      expect(frames).toHaveLength(1)
      frames.shift()!(2)
      expect(measurements).toHaveLength(2)
      nodeHandle.mockReturnValueOnce(61)
      measurements[1]()
      expect(reveal).toHaveBeenCalledExactlyOnceWith(61)
      await act(async () => tree.update(<Option value="ar" mounted={false} />))
      await act(async () => tree.update(<Option value="ar" />))
      expect(frames).toHaveLength(0)
      expect(AccessibilityInfo.sendAccessibilityEvent).not.toHaveBeenCalled()
    } finally {
      clock.mockRestore()
      if (tree) await act(async () => tree.unmount())
    }
  }
)

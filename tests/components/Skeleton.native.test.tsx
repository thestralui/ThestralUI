import { defaultConfig } from 'thestralui/presets/v6'
import {
  Theme,
  ThestralUIProvider,
  createThestralUI,
  setupMatchMedia,
} from 'thestralui/styling'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { NativeMediaQueryList } from '../../packages/thestralui/src/setup/media/mediaQueryList.native'
import { Skeleton } from '@thestralui/private-ui/skeleton'

const motion = vi.hoisted(() => ({ changed: (_enabled: boolean) => {} }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => false,
    addEventListener: (event: string, listener: (enabled: boolean) => void) => {
      if (event === 'reduceMotionChanged') motion.changed = listener
      return { remove() {} }
    },
  },
}))

const config = createThestralUI({
  ...defaultConfig,
  themes: {
    ...defaultConfig.themes,
    dark_preview: { ...defaultConfig.themes.dark, color: '#2783af' },
  },
})

setupMatchMedia((query) => new NativeMediaQueryList(query))

function style(node: TestRenderer.ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
}

function surfaces(tree: TestRenderer.ReactTestRenderer) {
  return tree.root.findAll(
    (node) => String(node.type) === 'View' && style(node).overflow === 'hidden'
  )
}

test('native text placeholders form a single accessible, busy progress indicator', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Skeleton
          shape="text"
          lines={3}
          size="4"
          dir="rtl"
          accessibilityLabel="Loading messages"
          accessibilityState={{ disabled: true }}
        />
      </ThestralUIProvider>
    )
  })
  try {
    const indicators = tree.root.findAll(
      (node) =>
        String(node.type) === 'View' && node.props.accessibilityRole === 'progressbar'
    )
    expect(indicators).toHaveLength(1)
    expect(indicators[0].props).toMatchObject({
      accessible: true,
      accessibilityLabel: 'Loading messages',
      accessibilityState: { busy: true, disabled: true },
    })
    expect(style(indicators[0]).direction).toBe('rtl')
    expect(surfaces(tree).map((line) => style(line).width)).toEqual([
      '100%',
      '100%',
      '70%',
    ])
    expect(surfaces(tree).map((line) => style(line).height)).toEqual(
      Array(3).fill(config.tokensParsed.size['4'].val)
    )
  } finally {
    await act(async () => tree.unmount())
  }
})

test('circles and rectangles resolve their dimensions and nested theme colors', async () => {
  const contents = (theme: 'light' | 'dark', subTheme?: string) => (
    <ThestralUIProvider key={theme} config={config} defaultTheme={theme}>
      <Theme name={subTheme}>
        <Skeleton shape="circle" size="6" />
        <Skeleton shape="rect" size={17} width={120} />
        {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
          <Skeleton key={size} shape="circle" size={size} />
        ))}
        <Skeleton shape="circle" />
      </Theme>
    </ThestralUIProvider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(contents('light'))
  })
  try {
    const [circle, rect, ...sizes] = surfaces(tree).map(style)
    const diameter = config.tokensParsed.size['6'].val
    expect(circle).toMatchObject({ width: diameter, height: diameter })
    expect(circle.borderTopLeftRadius).toBeGreaterThanOrEqual(diameter / 2)
    expect(rect).toMatchObject({ width: 120, height: 17 })
    expect(sizes.map((surface) => surface.width)).toEqual(
      (['2', '3', '4', '6', '8', '4'] as const).map(
        (token) => config.tokensParsed.size[token].val
      )
    )
    const colors = new Set([circle.backgroundColor])
    await act(async () => tree.update(contents('dark')))
    colors.add(style(surfaces(tree)[0]).backgroundColor)
    await act(async () => tree.update(contents('dark', 'preview')))
    colors.add(style(surfaces(tree)[0]).backgroundColor)
    expect(colors).not.toContain(undefined)
    expect(colors.size).toBe(3)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('native Reduce Motion removes the shimmer and preserves the loading surface', async () => {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Skeleton />
      </ThestralUIProvider>
    )
  })
  const highlights = () =>
    tree.root.findAll(
      (node) => String(node.type) === 'View' && style(node).position === 'absolute'
    )
  try {
    expect(highlights()).toHaveLength(1)
    await act(async () => motion.changed(true))
    expect(highlights()).toHaveLength(0)
    expect(surfaces(tree)).toHaveLength(1)
    expect(surfaces(tree)[0].props.accessibilityState).toMatchObject({ busy: true })
    await act(async () => motion.changed(false))
    expect(highlights()).toHaveLength(1)
  } finally {
    await act(async () => {
      motion.changed(false)
      tree.unmount()
    })
  }
})

test('native shimmer travel follows the measured width and reading direction in points', async () => {
  const driver = defaultConfig.animations
  const useAnimations = vi.fn(driver.useAnimations)
  const measured = createThestralUI({
    ...defaultConfig,
    animations: { ...driver, useAnimations },
  })
  const onLayout = vi.fn()
  const contents = (dir: 'ltr' | 'rtl') => (
    <ThestralUIProvider config={measured} defaultTheme="light">
      <Skeleton dir={dir} onLayout={onLayout} />
    </ThestralUIProvider>
  )
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(contents('ltr'))
  })
  const band = () =>
    tree.root.find(
      (node) => String(node.type) === 'View' && style(node).position === 'absolute'
    )
  const layout = (width: number) => ({
    nativeEvent: { layout: { x: 0, y: 0, width, height: 16 } },
  })
  const measure = (width: number) => act(async () => band().props.onLayout(layout(width)))
  const expectSweep = (start: number, end: number) => {
    const transforms = useAnimations.mock.calls.map(([input]) => input.style.transform)
    expect(transforms).toContainEqual([{ translateX: start }])
    expect(transforms.at(-1)).toEqual([{ translateX: end }])
    useAnimations.mockClear()
  }
  try {
    await act(async () => surfaces(tree)[0].props.onLayout(layout(160)))
    expect(onLayout).toHaveBeenCalledWith(layout(160))
    await measure(80)
    expectSweep(-120, 120)
    await act(async () => tree.update(contents('rtl')))
    expectSweep(120, -120)
    await measure(40)
    expectSweep(60, -60)
  } finally {
    await act(async () => tree.unmount())
  }
})

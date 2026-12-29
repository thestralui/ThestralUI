import { Alert, type AlertProps } from '@thestralui/private-ui/alert'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { normalizeCSSColor, rgba } from '@thestralui/core/color/normalize'
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const announce = vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
  return vi.fn()
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  AccessibilityInfo: { announceForAccessibilityWithOptions: announce },
}))

const config = createThestralUI(defaultConfig)

function banner(props: AlertProps, theme = 'light') {
  return (
    <ThestralUIProvider key={theme} config={config} defaultTheme={theme}>
      <Alert testID="banner" {...props} />
    </ThestralUIProvider>
  )
}

async function renderBanner(props: AlertProps) {
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(banner(props))
  })
  return tree
}

function host(root: ReactTestInstance, match: (node: ReactTestInstance) => boolean) {
  return root.find((node) => typeof node.type === 'string' && match(node))
}

function style(node: ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
}

type Appearance = 'light' | 'dark'
type PaintedColor = string | { dynamic: Record<Appearance, string> }

function paintedColor(color: PaintedColor, appearance: Appearance) {
  return typeof color === 'string' ? color : color.dynamic[appearance]
}

function luminance(color: string) {
  const packed = normalizeCSSColor(color)
  if (packed === null) throw new Error('Invalid painted color ' + color)
  const { r, g, b, a } = rgba(packed)
  expect(a).toBe(1)
  const linear = (channel: number) => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

test('keeps the alert close glyph inside its fixed frame at accessibility sizes', async () => {
  const tree = await renderBanner({ title: 'Saved', onDismiss: vi.fn() })
  try {
    const mark = host(tree.root, (node) => node.props.testID === 'symbol-close')
    expect(mark.props.symbolName).toBe('xmark')
    expect(mark.props.pointSize).toBeGreaterThan(0)
    expect(style(mark)).toMatchObject({
      width: mark.props.pointSize,
      height: mark.props.pointSize,
    })
    expect(mark.props.fitToFrame).toBe(true)
  } finally {
    await act(async () => tree.unmount())
    announce.mockClear()
  }
})

test('exposes the native announcement separately from the action and dismiss control', async () => {
  const onDismiss = vi.fn()
  const props: AlertProps = {
    title: 'Service interrupted',
    description: 'Try again soon.',
    icon: <View testID="decoration" />,
    action: <View role="button" testID="retry" />,
    onDismiss,
  }
  const tree = await renderBanner(props)
  try {
    expect(announce).toHaveBeenCalledExactlyOnceWith(
      'Service interrupted. Try again soon.',
      { queue: true }
    )
    const message = (live: string) =>
      host(tree.root, (node) => node.props.accessibilityLiveRegion === live)
    expect(message('polite').props).toMatchObject({ accessible: true, role: 'status' })
    await act(async () => tree.update(banner({ ...props, variant: 'danger' })))
    expect(announce).toHaveBeenCalledTimes(1)
    await act(async () =>
      tree.update(banner({ ...props, variant: 'danger', description: 'Try again now.' }))
    )
    expect(announce).toHaveBeenLastCalledWith('Service interrupted. Try again now.', {
      queue: false,
    })
    const urgent = message('assertive')
    expect(urgent.props).toMatchObject({ accessible: true, role: 'alert' })
    const title = host(urgent, (node) => node.children.includes('Service interrupted'))
    const description = host(urgent, (node) => node.children.includes('Try again now.'))
    expect(style(title)).toMatchObject({ fontSize: 16, lineHeight: 21 })
    expect(style(description)).toMatchObject({ fontSize: 15, lineHeight: 20 })
    expect(urgent.findAll((node) => node.props.testID === 'retry')).toHaveLength(0)
    const hidden = host(
      tree.root,
      (node) =>
        node.props.accessibilityElementsHidden === true &&
        node.findAll((child) => child.props.testID === 'decoration').length > 0
    )
    expect(hidden.props.importantForAccessibility).toBe('no-hide-descendants')
    expect(host(hidden, (node) => node.props.testID === 'decoration')).toBeDefined()

    const dismiss = host(tree.root, (node) => node.props.accessibilityLabel === 'Dismiss')
    expect(urgent.findAll((node) => node === dismiss)).toHaveLength(0)
    await act(async () => {
      dismiss.props.onResponderGrant(pressEvent())
      dismiss.props.onResponderRelease(pressEvent())
    })
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(
      tree.root.findAll(
        (node) => node.props.testID === 'banner' && typeof node.type === 'string'
      )
    ).toHaveLength(0)
  } finally {
    await act(async () => tree.unmount())
  }
})

test('keeps title and description contrast at least 4.5:1 in light, dark and nested themes', async () => {
  const props = {
    title: 'Account',
    description: 'Review your changes.',
    onDismiss: vi.fn(),
  }
  const tree = await renderBanner(props)
  try {
    for (const theme of [
      'light',
      'dark',
      'light_green',
      'dark_red',
      'light_inverse',
      'dark_inverse',
    ]) {
      const surfaces = new Set<string>()
      const appearance = theme.startsWith('dark') ? 'dark' : 'light'
      for (const variant of ['info', 'success', 'warning', 'danger'] as const) {
        await act(async () => tree.update(banner({ ...props, variant }, theme)))
        const frame = style(host(tree.root, (node) => node.props.testID === 'banner'))
        const surface = paintedColor(frame.backgroundColor, appearance)
        const background = luminance(surface)
        surfaces.add(surface)
        const mark = host(tree.root, (node) => node.props.testID === 'symbol-close')
        expect(mark.props.symbolName).toBe('xmark')
        expect(mark.props.ink).toBeDefined()
        const inks = [
          ...[props.title, props.description].map((label) => ({
            label,
            ink: style(host(tree.root, (node) => node.children.includes(label))).color,
          })),
          { label: 'Dismiss', ink: mark.props.ink },
        ]
        for (const { label, ink } of inks) {
          const foreground = luminance(paintedColor(ink, appearance))
          const ratio =
            (Math.max(foreground, background) + 0.05) /
            (Math.min(foreground, background) + 0.05)
          expect(ratio, theme + ' ' + variant + ' ' + label).toBeGreaterThanOrEqual(4.5)
        }
      }
      expect(surfaces.size, theme).toBe(4)
    }
  } finally {
    await act(async () => tree.unmount())
  }
})

test('scales the banner padding and lays out a row in the requested reading direction', async () => {
  const tree = await renderBanner({ title: 'Notice', direction: 'rtl' })
  const frame = () => style(host(tree.root, (node) => node.props.testID === 'banner'))
  try {
    expect(frame()).toMatchObject({ direction: 'rtl', flexDirection: 'row' })
    expect(frame().borderTopWidth).toBe(0)
    expect(frame().borderTopLeftRadius).toBeGreaterThanOrEqual(12)
    const defaultPadding = frame().paddingTop
    const paddings: number[] = []
    for (const size of ['sm', 'md', 'lg'] as const) {
      await act(async () => tree.update(banner({ size, direction: 'ltr' })))
      expect(frame()).toMatchObject({ direction: 'ltr', flexDirection: 'row' })
      paddings.push(frame().paddingTop)
    }
    expect(paddings[0]).toBeLessThan(paddings[1])
    expect(paddings[1]).toBe(defaultPadding)
    expect(paddings[1]).toBeLessThan(paddings[2])
  } finally {
    await act(async () => tree.unmount())
  }
})

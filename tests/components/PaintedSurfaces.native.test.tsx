import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  View,
  getNativeCapabilities,
  Text,
} from 'thestralui/styling'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { LinearGradient } from '@thestralui/ui/components/media/gradient/index'
import { normalizeCSSColor } from '@thestralui/core/color/normalize'
import * as ReactNative from 'react-native'
import { Card, CardHeader, CardFooter, Button } from 'thestralui'
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestInstance,
} from 'react-test-renderer'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { createElement } from 'react'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  ActivityIndicator: 'ActivityIndicator',
}))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const defaults = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...defaults,
  shorthands: { ...defaults.shorthands, ink: 'color' },
  themes: { ...defaults.themes, dark: { ...defaults.themes.dark, signal: '#660011' } },
})
const capabilities = getNativeCapabilities().modules.ThestralComponents
const originalBrush = capabilities.linearBrush,
  originalProgress = capabilities.circularProgress
let tree: ReactTestRenderer | undefined
async function mount(child: React.ReactNode, theme: 'light' | 'dark' = 'light') {
  const app = (
    <ThestralUIProvider config={config} defaultTheme={theme}>
      {child}
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
  return tree!.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  capabilities.linearBrush = originalBrush
  capabilities.circularProgress = originalProgress
})
const host = (root: ReactTestInstance, id: string) =>
  root.find((n) => typeof n.type === 'string' && n.props.testID === id)
const flat = (node: ReactTestInstance) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))
async function spinner(
  props: Record<string, unknown>,
  theme: 'light' | 'dark' = 'light'
) {
  capabilities.circularProgress = false
  const root = await mount(<Spinner testID="frame" {...props} />, theme)
  return {
    frame: host(root, 'frame'),
    graphic: root.findByType('ActivityIndicator' as never),
  }
}
async function gradient(props: Record<string, unknown> = {}) {
  capabilities.linearBrush = false
  const root = await mount(
    <LinearGradient
      testID="frame"
      colors={['#ff0000', '#00ff00']}
      width={100}
      height={100}
      {...props}
    />
  )
  const frame = host(root, 'frame')
  const paint = frame.findAll((n) => typeof n.type === 'string' && n !== frame)[0]!
  return { frame, paint, style: flat(paint) }
}

test('the spinner slots its caller host around the indicator', async () => {
  capabilities.circularProgress = false
  const root = await mount(<Spinner asChild>{createElement('custom-host')}</Spinner>)
  const outer = root.findByType('custom-host' as never)
  expect(outer.findAllByType('ActivityIndicator' as never)).toHaveLength(1)
})

test('inset gradient endpoints move the color stops', async () => {
  const normal = await gradient({ start: [0, 0], end: [1, 0] })
  const inset = await gradient({ start: [0.25, 0], end: [0.75, 0] })
  expect(inset.style).not.toEqual(normal.style)
  expect(JSON.stringify(inset.style)).toMatch(/25%|0\.25/)
  expect(JSON.stringify(inset.style)).toMatch(/75%|0\.75/)
})

test('an actionable native spinner announces a button', async () => {
  const { frame } = await spinner({ onPress: vi.fn() })
  expect(frame.props.role ?? frame.props.accessibilityRole).toBe('button')
})

test('the native card clips painted bands to its rounded corners', async () => {
  const root = await mount(
    <Card testID="card">
      <Card.Header backgroundColor="color" />
    </Card>
  )
  expect(flat(host(root, 'card')).overflow).toBe('hidden')
})

test('omitted start and end coordinates use the center of each horizontal edge', async () => {
  const implicit = await gradient({ end: [1, 1] })
  const explicit = await gradient({ start: [0.5, 0], end: [1, 1] })
  expect(implicit.style).toEqual(explicit.style)
})

test('a gradient keeps a positioning context for its private paint', async () => {
  const { frame } = await gradient({ position: 'static' })
  expect(flat(frame).position).toBe('relative')
})

test('a pass-through gradient cannot paint an unrelated ancestor', async () => {
  capabilities.linearBrush = false
  const root = await mount(
    <LinearGradient passThrough>
      <View testID="content" />
    </LinearGradient>
  )
  expect(host(root, 'content')).toBeTruthy()
  expect(
    root.findAll((n) => typeof n.type === 'string' && flat(n).position === 'absolute')
  ).toHaveLength(0)
})

test('conditional paint reaches the spinner after native selection', async () => {
  const { graphic } = await spinner({ color: '#ff0000 native:#00ff00' })
  expect(graphic.props.color).toBe('#00ff00')
})

test('configured color aliases tint the spinner', async () => {
  expect((await spinner({ ink: '#113355' })).graphic.props.color).toBe('#113355')
})

test('the card footer wraps actions when a row is too narrow', async () => {
  const root = await mount(
    <Card.Footer width={80} testID="footer">
      <View width={60} />
      <View width={60} />
    </Card.Footer>
  )
  expect(flat(host(root, 'footer')).flexWrap).toBe('wrap')
})

test('large circular progress respects narrow native bounds', async () => {
  capabilities.circularProgress = true
  const root = await mount(<Spinner size="large" width={18} height={18} />)
  const style = flat(
    root.findByType((android ? 'MaterialProgressView' : 'SystemProgressView') as never)
  )
  expect(style).toMatchObject({ maxWidth: '100%', maxHeight: '100%' })
})

if (!android)
  test('VoiceOver can reach the spinner name on its accessible wrapper', async () => {
    const { frame, graphic } = await spinner({ accessibilityLabel: 'Saving' })
    expect(frame.props).toMatchObject({ accessible: true, accessibilityLabel: 'Saving' })
    expect(graphic.props.accessible).toBe(false)
  })

test('the root card part exports share the styled implementations', async () => {
  expect(CardHeader).toBe(Card.Header)
  expect(CardFooter).toBe(Card.Footer)
})

test('the card background stays behind body content even when inserted last', async () => {
  const root = await mount(
    <Card>
      <Text>Caption</Text>
      <Card.Background testID="paint" />
    </Card>
  )
  expect(flat(host(root, 'paint')).zIndex).toBeLessThan(0)
})

test('prototype names cannot crash gradient token resolution', async () => {
  const { paint } = await gradient({ colors: ['toString', '#ffffff'] })
  expect(paint).toBeTruthy()
})

test('the private gradient paint ignores pointer events', async () => {
  const { paint, style } = await gradient({ pointerEvents: 'box-none' })
  expect(paint.props.pointerEvents ?? style.pointerEvents).toBe('none')
})

for (const brush of android ? [false, true] : [false]) {
  test(`a gradient clips only the rounded fill, leaving keyboard focus visible (brush ${brush})`, async () => {
    capabilities.linearBrush = brush
    if (brush) {
      // The renderer's identity stub would skip the Android brush. Like RN,
      // pass its view manager numeric ARGB colors.
      const process = vi
        .spyOn(ReactNative, 'processColor')
        .mockImplementation((value) => {
          const color = typeof value === 'string' ? normalizeCSSColor(value) : null
          return color == null ? null : ((color << 24) | (color >>> 8)) >>> 0
        })
      onTestFinished(() => process.mockRestore())
    }
    const root = await mount(
      <LinearGradient
        testID="frame"
        width={100}
        height={44}
        borderRadius={12}
        style={[{ borderTopLeftRadius: 6 }]}
        colors={['#ff0000', '#00ff00']}
      >
        <View
          testID="action"
          width={100}
          height={44}
          role="button"
          tabIndex={0}
          onPress={vi.fn()}
          outlineWidth="focus:2px"
          outlineStyle="focus:solid"
          outlineColor="focus:#111111"
          outlineOffset={2}
        />
      </LinearGradient>
    )
    const action = host(root, 'action')
    expect(flat(action).outlineWidth ?? 0).toBe(0)
    await act(async () => action.props.onFocus({ target: action, currentTarget: action }))
    expect(flat(action)).toMatchObject({ outlineWidth: 2, outlineOffset: 2 })
    const frame = host(root, 'frame')
    expect(flat(frame).overflow ?? 'visible').toBe('visible')
    const mask = frame.find(
      (node) => typeof node.type === 'string' && flat(node).overflow === 'hidden'
    )
    for (const node of [frame, mask]) {
      const style = flat(node)
      expect(
        ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(
          (corner) => style[`border${corner}Radius`] ?? style.borderRadius
        )
      ).toEqual([6, 12, 12, 12])
    }
    expect(mask.findAllByProps({ testID: 'action' })).toHaveLength(0)
    expect(
      mask.findAll(
        (node) =>
          typeof node.type === 'string' &&
          !!(brush
            ? node.props.configuration?.colors
            : flat(node).experimental_backgroundImage)
      )
    ).toHaveLength(1)
  })
}

test('a gradient still honors explicit clipping on the frame', async () => {
  const { frame } = await gradient({ overflow: 'hidden' })
  expect(flat(frame).overflow).toBe('hidden')
})

test('an explicit spinner theme controls theme token lookup', async () => {
  const { graphic } = await spinner({ theme: 'dark', color: 'color' })
  expect(graphic.props.color).toBe(config.themes.dark.color.val)
})

test('gradient stops follow the local theme before the paint is created', async () => {
  const themed = await gradient({ theme: 'dark', colors: ['color', 'background'] })
  const explicit = await gradient({
    colors: [config.themes.dark.color.val, config.themes.dark.background.val],
  })
  expect(themed.style).toEqual(explicit.style)
})

test('native dynamic color stops resolve without object text or loss of dark paint', async () => {
  const themed = await gradient({
    theme: 'dark',
    colors: [{ dynamic: { light: '#111111', dark: '#552233' } }, '#ffffff'],
  })
  const explicit = await gradient({ colors: ['#552233', '#ffffff'] })
  expect(themed.style).toEqual(explicit.style)
})

test('a token introduced by the next theme repaints a mounted spinner', async () => {
  await spinner({ color: 'signal' })
  const { graphic } = await spinner({ color: 'signal' }, 'dark')
  expect(graphic.props.color).toBe('#660011')
})

test('spinner token opacity modifiers resolve to a native color', async () => {
  const { graphic } = await spinner({ color: 'color/50' })
  expect(graphic.props.color).toMatch(/0\.5|\.5\)|80$/)
})

test('native Button creates a system action on the chosen platform', async () => {
  const root = await mount(<Button native>Save</Button>)
  expect(
    root.findAll(
      (n) =>
        typeof n.type === 'string' &&
        (n.props.configuration?.title === 'Save' ||
          (n.props.title === 'Save' && n.props.onIntrinsicSize))
    )
  ).toHaveLength(1)
})

if (android)
  test('a native Android card mounts a Material card host', async () => {
    const root = await mount(
      <Card native>
        <View />
      </Card>
    )
    expect(root.findAllByType('MaterialCardHost' as never)).toHaveLength(1)
  })

test('the elevated system card leaves its exterior shadow unclipped', async () => {
  const root = await mount(
    <Card native testID="elevated" variant="elevated" width={160} height={64} />
  )
  expect(flat(host(root, 'elevated')).overflow ?? 'visible').toBe('visible')
})

test('a square card does not crop the elevation of its child card', async () => {
  const root = await mount(
    <Card testID="outer" width={160} borderRadius={0} backgroundColor="transparent">
      <Card native variant="elevated" height={64} />
    </Card>
  )
  expect(flat(host(root, 'outer')).overflow ?? 'visible').toBe('visible')
})

test('a spinner centers its glyph in a tall frame unless the caller overrides it', async () => {
  expect(flat((await spinner({ height: 120 })).frame).justifyContent).toBe('center')
  expect(
    flat((await spinner({ height: 120, justifyContent: 'flex-end' })).frame)
      .justifyContent
  ).toBe('flex-end')
})

test('a nonempty invalid gradient name falls back to the default brush', async () => {
  const errors = vi.spyOn(console, 'error')
  try {
    const invalid = await gradient({
      colors: ['notacolor', 'tomato'],
      locations: [0.2, 0.9],
    })
    const standard = await gradient({ colors: ['#000', '#fff'] })
    expect(invalid.style).toEqual(standard.style)
    expect(errors.mock.calls.flat().join(' ')).toContain('invalid color tokens')
  } finally {
    errors.mockRestore()
  }
})

test('currentColor resolves to native theme ink for a spinner', async () => {
  const { graphic } = await spinner({ color: 'currentColor' })
  expect(graphic.props.color).toBe(config.themes.light.color.val)
})

if (!android)
  test.each(['light', 'dark'] as const)(
    'the default UIKit activity indicator uses contrasting %s theme ink',
    async (scheme) => {
      capabilities.circularProgress = true
      const root = await mount(<Spinner size="large" />, scheme)
      const host = root.findByType('SystemProgressView' as never)
      expect(host.props.tint).toBe(
        ReactNative.processColor(config.themes[scheme].color.val)
      )
    }
  )

test.each([' notacolor ', 'not_a_color', '$missing', '#badhex', 'bogus(1)'])(
  'invalid native gradient stop %s resets both colors and positions',
  async (stop) => {
    const invalid = await gradient({ colors: [stop, 'tomato'], locations: [0.2, 0.8] })
    const standard = await gradient({ colors: ['#000', '#fff'] })
    expect(invalid.style).toEqual(standard.style)
  }
)

test('valid names, transparent and alpha notation keep their native gradient stops', async () => {
  const errors = vi.spyOn(console, 'error')
  try {
    const valid = await gradient({
      colors: ['tomato', 'transparent', 'rgb(25 70 130 / 0.4)'],
      locations: [0.1, 0.4, 0.9],
    })
    const standard = await gradient({ colors: ['#000', '#fff'] })
    expect(valid.style).not.toEqual(standard.style)
    expect(errors.mock.calls.flat().join(' ')).not.toContain('invalid color tokens')
  } finally {
    errors.mockRestore()
  }
})

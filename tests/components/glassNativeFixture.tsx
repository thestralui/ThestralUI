import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import type { RefProp, ThestralUIElement } from 'thestralui/styling'
import type { GlassProps } from 'thestralui/glass'
import { createElement, type FunctionComponent, type ReactNode } from 'react'
import { beforeEach, expect, onTestFinished, vi } from 'vitest'
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer'

const a11y = vi.hoisted(() => {
  const native = require('react-native')
  const platform = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
  const state = {
    get contrastEvent() {
      return native.Platform.OS === 'android'
        ? 'highTextContrastChanged'
        : 'darkerSystemColorsChanged'
    },
    initial: false,
    contrastInitial: Promise.resolve(false),
    contrastEvents: new Map<string, (value: boolean) => void>(),
    change: (value: boolean) =>
      state.contrastEvents.get('reduceTransparencyChanged')?.(value),
  }
  native.Platform.OS = platform
  native.Platform.Version = platform === 'android' ? 36 : '18.0'
  native.AccessibilityInfo = {
    isReduceTransparencyEnabled: () => Promise.resolve(state.initial),
    isDarkerSystemColorsEnabled: () =>
      native.Platform.OS === 'ios' ? state.contrastInitial : Promise.resolve(false),
    isHighTextContrastEnabled: () =>
      native.Platform.OS === 'android' ? state.contrastInitial : Promise.resolve(false),
    addEventListener: (event: string, cb: (value: boolean) => void) => {
      state.contrastEvents.set(event, cb)
      return {
        remove: () => {
          if (state.contrastEvents.get(event) === cb) state.contrastEvents.delete(event)
        },
      }
    },
  }
  return state
})

export { a11y }

// An Android blur samples a mounted sibling. A missing target is a separate solid case.
export const nativeBlur = {
  BlurView: 'BlurView',
  ...(process.env.TEST_NATIVE_PLATFORM === 'android'
    ? { BlurTargetView: 'BlurTargetView' }
    : {}),
}

// Explicit platform cases select the bridge before loadGlass imports the public entry.
// The native constants read the environment as well as React Native's platform.
export function mockGlassPlatform(os: 'android' | 'ios') {
  const { Platform } = require('react-native')
  const original = { OS: Platform.OS, Version: Platform.Version }
  vi.stubEnv('TEST_NATIVE_PLATFORM', os)
  // A new simulated device also has a distinct Expo module registry.
  vi.stubGlobal('expo', { modules: { ...(globalThis as any).expo?.modules } })
  Object.assign(Platform, { OS: os, Version: os === 'android' ? 36 : '18.0' })
  onTestFinished(() => {
    Object.assign(Platform, original)
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })
}

vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  const { normalizeCSSColor } = await import('@thestralui/core/color/normalize')
  return {
    ...rn,
    AccessibilityInfo: require('react-native').AccessibilityInfo,
    Platform: require('react-native').Platform,
    BackHandler: { addEventListener: () => ({ remove() {} }) },
    // RN processColor returns ARGB; the renderer peer otherwise passes strings through.
    processColor: (color: string) => {
      const rgba = normalizeCSSColor(color)
      return rgba == null ? null : ((rgba << 24) | (rgba >>> 8)) >>> 0
    },
    findNodeHandle: (view: { nativeTag: number }) => view.nativeTag,
    I18nManager: { isRTL: false },
    StyleSheet: {
      ...rn.StyleSheet,
      flatten: (style: unknown) => Object.assign({}, ...[style].flat(Infinity)),
    },
  }
})

type Natives = Partial<
  Record<
    | 'GlassView'
    | 'GlassContainer'
    | 'BlurView'
    | 'BlurTargetView'
    | 'NativeButton'
    | 'NativeInput'
    | 'NativeWindowTint'
    | 'NativePageControl',
    string
  >
>
const base = getDefaultThestralUIConfig()
const radiusShorthand = { rounded: 'borderRadius' } as const
type ConfiguredGlassProps = GlassProps &
  RefProp<ThestralUIElement> & {
    [Key in keyof typeof radiusShorthand]?: GlassProps[(typeof radiusShorthand)[Key]]
  }
type ConfiguredGlass = typeof import('thestralui/glass').Glass &
  FunctionComponent<ConfiguredGlassProps>

// Use a fresh component graph for each simulated native registry.
export const loadGlass = renderDesign.bind(null, 'native')
export const loadSameStyle = renderDesign.bind(null, 'same-style')
async function renderDesign(
  design: 'native' | 'same-style',
  natives?: Natives,
  theme: 'light' | 'dark' = 'light',
  glassStyle?: 'clear' | 'regular',
  content:
    | ConfiguredGlassProps
    | ((
        Glass: ConfiguredGlass,
        View: typeof import('thestralui/styling').View
      ) => ReactNode) = { tint: 'ink/80', surface: 'ink' },
  entry?: Pick<typeof import('thestralui/glass'), 'Glass'> &
    Pick<
      typeof import('thestralui/styling'),
      'ThestralUIProvider' | 'createThestralUI' | 'View'
    >,
  createNodeMock?: TestRenderer.TestRendererOptions['createNodeMock']
) {
  vi.resetModules()
  const sameStyle = design === 'same-style'
  if (sameStyle) {
    vi.doMock(
      '../../packages/ui/dist/esm/components/surfaces/glass/same-style-effects.native.js',
      () => ({
        loadStyleEffects: () => natives ?? {},
      })
    )
  }
  if (
    natives &&
    !sameStyle &&
    Object.keys(natives).some((name) => name !== 'BlurTargetView' && name !== 'BlurView')
  ) {
    vi.doMock(
      '../../packages/thestralui/dist/esm/setup/glass/nativeModules.native.js',
      () => ({
        // Expo exports components which forward their props and children to native views.
        loadGlassModules: () =>
          Object.fromEntries(
            Object.entries({
              ...(natives.GlassView && { GlassContainer: 'GlassContainer' }),
              ...natives,
            }).map(([name, host]) => [
              name,
              (props: Record<string, unknown>) => createElement(host, props),
            ])
          ),
      })
    )
  } else {
    vi.doUnmock('../../packages/thestralui/dist/esm/setup/glass/nativeModules.native.js')
  }
  // Keep the provider and component in the same module instance after a reset.
  const { ThestralUIProvider, createThestralUI, View } =
    entry ?? (await import('thestralui/styling'))
  const { Glass } =
    entry ??
    (sameStyle
      ? await import('thestralui/glass/same-style')
      : await import('thestralui/glass'))
  const nativeControls = natives?.BlurTargetView
    ? sameStyle
      ? await import('thestralui/glass/same-style')
      : await import('thestralui/glass/native')
    : undefined
  const config = createThestralUI({
    ...base,
    shorthands: { ...base.shorthands, ...radiusShorthand },
    tokens: { ...base.tokens, radius: { ...base.tokens.radius, full: 9999 } },
    themes: {
      ...base.themes,
      ocean: Object.defineProperty(
        { ...base.themes.dark },
        Symbol.for('thestralui.theme.scheme'),
        {
          value: 'dark',
        }
      ),
      darkness: base.themes.light,
      light_brand: { ...base.themes.light, accent: '#5b3fff' },
      light_v6: { ...base.themes.light, 'accent-background': '#123456' },
      dark_brand: { ...base.themes.dark, accent: '#6b51ff' },
      dark_brand_local: { ...base.themes.dark, accent: '#f13e75' },
      light: {
        ...base.themes.light,
        ink: '#141315',
        dynamicGlass: {
          isVar: true,
          key: 'dynamicGlass',
          name: 'dynamicGlass',
          variable: '',
          val: {
            dynamic: {
              light: '#fff6',
              dark: '#1116',
              highContrastLight: '#fffe',
              highContrastDark: '#111d',
            },
          },
        },
      },
      dark: { ...base.themes.dark, ink: '#f6f6f6' },
    },
  })
  let tree!: TestRenderer.ReactTestRenderer
  const scene = typeof content === 'function' ? await content(Glass, View) : undefined
  const material =
    typeof content === 'function' ? (
      scene
    ) : (
      <Glass.Group spacing="4">
        <Glass
          testID="outer"
          glassStyle={glassStyle}
          interactive
          borderRadius="6"
          padding="4"
          {...content}
        >
          <Glass testID="inner" glassStyle={glassStyle} />
        </Glass>
      </Glass.Group>
    )
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme={theme}>
        {nativeControls ? (
          <nativeControls.GlassBackdrop content={<View testID="background-media" />}>
            {material}
          </nativeControls.GlassBackdrop>
        ) : (
          material
        )}
      </ThestralUIProvider>,
      {
        createNodeMock:
          createNodeMock ??
          ((node) =>
            ['BlurTargetView', 'MaterialBackdropView'].includes(String(node.type))
              ? { nativeTag: 42 }
              : null),
      }
    )
  })
  const find = (type: string) => tree.root.findAll((node) => String(node.type) === type)
  const style = (node: TestRenderer.ReactTestInstance) =>
    Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean))
  const frame = () => find('View').find((node) => node.props.testID === 'outer')!
  const tintLayers = (node: TestRenderer.ReactTestInstance) =>
    node.findAll(
      (child) => String(child.type) === 'View' && style(child).position === 'absolute'
    )
  return { tree, find, style, frame, tintLayers }
}

export const themes = [
  { theme: 'light', ink: 'rgba(20,19,21,0.8)', surface: '#141315', background: '#fff' },
  { theme: 'dark', ink: 'rgba(246,246,246,0.8)', surface: '#f6f6f6', background: '#000' },
] as const

const materials = [
  {
    glassStyle: 'regular',
    white: 'rgba(255,255,255,0.6)',
    intensity: 80,
  },
  {
    glassStyle: 'clear',
    white: 'rgba(255,255,255,0.25)',
    intensity: 50,
  },
] as const

export const materialCases = themes.flatMap((theme) =>
  materials.map((material) => ({ ...theme, ...material }))
)

export function hostChildren(parent: ReactTestInstance) {
  return parent.findAll((node) => node !== parent && typeof node.type === 'string', {
    deep: false,
  })
}

export const layoutFrame = (deliver: () => void) =>
  act(async () => {
    deliver()
    await new Promise<void>((done) => {
      requestAnimationFrame(() => done())
    })
  })

export async function expectCapsuleAfterResize(host: 'GlassView' | 'BlurView' | 'View') {
  const onLayout = vi.fn()
  const { tree, find, style, tintLayers } = await (
    host === 'GlassView' ? loadGlass : loadSameStyle
  )(
    host === 'View' ? {} : host === 'BlurView' ? nativeBlur : { GlassView: host },
    'light',
    'regular',
    { rounded: 'full', tint: 'ink', onLayout }
  )
  const frame = find(host).find((node) => node.props.testID === 'outer')!
  try {
    // A host without synchronous bounds keeps its children and starts with an open clip.
    expect(style(frame).borderTopLeftRadius).toBe(0)
    expect(hostChildren(frame)).not.toHaveLength(0)
    for (const [width, height, radius] of [
      [360, 200, 100],
      [44, 160, 22],
      [91, 90, 45],
      [0, 0, 0],
      [360, 40, 20],
    ]) {
      const event = { nativeEvent: { layout: { x: 0, y: 0, width, height } } }
      await layoutFrame(() => frame.props.onLayout(event))
      expect(onLayout).toHaveBeenLastCalledWith(event)
      expect(style(frame)).toMatchObject({
        overflow: host === 'GlassView' ? 'visible' : 'hidden',
        borderTopLeftRadius: radius,
        borderTopRightRadius: radius,
        borderBottomLeftRadius: radius,
        borderBottomRightRadius: radius,
      })
      if (host === 'GlassView') expect(tintLayers(frame)).toHaveLength(0)
      if (host === 'BlurView' && process.env.TEST_NATIVE_PLATFORM === 'android') {
        expect(tintLayers(frame)).toHaveLength(0)
        expect(style(frame).backgroundColor).toBeUndefined()
      } else if (host === 'BlurView') {
        const tint = style(tintLayers(frame)[0])
        expect(tint.overflow).toBeUndefined()
        expect(tint.borderTopLeftRadius).toBeUndefined()
      }
    }
    expect(onLayout).toHaveBeenCalledTimes(5)
  } finally {
    await act(async () => tree.unmount())
  }
}

export async function pressControl(node: ReactTestInstance) {
  await act(async () => {
    expect(node.props.onStartShouldSetResponder(pressEvent())).toBe(true)
    node.props.onResponderGrant(pressEvent())
    node.props.onResponderRelease(pressEvent())
  })
}

export function expectSolidSurfaces(
  { find, style }: Awaited<ReturnType<typeof loadGlass>>,
  surface: string,
  background: string
) {
  expect(find('GlassView')).toHaveLength(0)
  expect(find('GlassContainer')).toHaveLength(0)
  expect(find('BlurView')).toHaveLength(0)
  expect(
    style(find('View').find((node) => node.props.testID === 'outer')!).backgroundColor
  ).toBe(surface)
  expect(
    style(find('View').find((node) => node.props.testID === 'inner')!).backgroundColor
  ).toBe(background)
}

beforeEach(() => {
  a11y.initial = false
  a11y.contrastInitial = Promise.resolve(false)
  a11y.contrastEvents.clear()
})

import { compileFunction } from 'node:vm'
import './lib/nativeTarget'

import { transform } from 'esbuild'
import * as ReactModule from 'react'
import * as JSXRuntime from 'react/jsx-runtime'
import * as ReactNative from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

import * as NativeDOM from 'thestralui/dom'
import configDefault from '@thestralui/test-config'
import * as ThestralUICore from 'thestralui/styling'
import * as Compiled from 'thestralui/compiled'
import { ThestralUIProvider, Text, createThestralUI } from 'thestralui/styling'
import { setupHooks } from 'thestralui/styling'
// the module a native bundler picks for `html` from thestralui/styling, which is
// what runs when the compiler did not: the vitest resolver does not do the
// platform extension swap for this pair
import { html } from '@thestralui/ui/styling/html/html.native'
import { extractForNative } from './lib/extract'

vi.mock('react-native', async (importOriginal) => {
  const original = await importOriginal<typeof import('react-native')>()
  const { createElement } = await import('react')
  const host = (name: string) => (props: Record<string, unknown>) =>
    createElement(name, props, props.children as any)
  return {
    ...original,
    Image: host('Image'),
    Platform: { ...original.Platform, OS: 'macos' },
    Pressable: host('Pressable'),
    Text: host('Text'),
    Switch: host('Switch'),
    RefreshControl: host('RefreshControl'),
    TextInput: host('TextInput'),
    View: host('View'),
    StyleSheet: {
      ...original.StyleSheet,
      flatten: (style: unknown) => style,
    },
    useWindowDimensions: () => ({ width: 1000, height: 800, scale: 1, fontScale: 1 }),
  }
})

vi.mock(
  '../../../../packages/thestralui/src/setup/constants',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../packages/thestralui/src/setup/constants')
    >()),
    isNativeDesktop: true,
    isWeb: false,
  })
)

const config = createThestralUI(configDefault.getDefaultThestralUIConfig('native'))
setupHooks({
  getBaseViews: () => ({
    Text: ReactNative.Text,
    View: ReactNative.View,
    TextAncestor: null,
  }),
})

function styleValue(node: { props: { style?: unknown } }, key: string) {
  const styles = (Array.isArray(node.props.style) ? node.props.style : [node.props.style])
    .flat(Infinity)
    .filter(Boolean) as Record<string, unknown>[]
  return styles.reduce<unknown>(
    (value, style) => (key in style ? style[key] : value),
    undefined
  )
}

function findPrimitive(renderer: ReactTestRenderer, type: string, testID: string) {
  return renderer.root
    .findAllByType(type as any)
    .find((node) => node.props.testID === testID)!
}

function findTestIDEvent(renderer: ReactTestRenderer, testID: string, event: string) {
  const matches = renderer.root
    .findAll((node) => node.props.testID === testID)
    .filter((node) => typeof node.props[event] === 'function')
  if (!matches.length) throw new Error(`No ${event} handler for ${testID}`)
  return matches.at(-1)!
}

async function executeCompiled(
  source: string,
  expectedDiagnostics: string[] = [],
  os = ReactNative.Platform.OS,
  configPath?: string
) {
  const output = await extractForNative(source, { options: { config: configPath } })
  expect(output.diagnostics.map(({ code }) => code)).toEqual(expectedDiagnostics)
  const transformed = await transform(output.code, {
    format: 'cjs',
    jsx: 'automatic',
    loader: 'tsx',
    platform: 'node',
    target: 'es2021',
  })
  const compiledModule = {
    exports: {} as Record<
      string,
      ReactModule.ComponentType<{ onClick?: () => void; active?: boolean }>
    >,
  }
  const localRequire = (specifier: string) => {
    if (specifier === 'react') return ReactModule
    if (specifier === 'react/jsx-runtime') return JSXRuntime
    if (specifier === 'react-native') {
      return { ...ReactNative, Platform: { ...ReactNative.Platform, OS: os } }
    }
    // the lowered file keeps its `html` import; every member of it throws, so a
    // tag the compiler failed to replace fails the test rather than rendering
    if (specifier === 'thestralui/styling') return ThestralUICore
    if (specifier === 'thestralui/compiled') return Compiled
    if (specifier === 'thestralui/dom') return NativeDOM
    throw new Error(`Unexpected compiled dependency: ${specifier}`)
  }
  compileFunction(transformed.code, ['require', 'module', 'exports'], {
    filename: 'domCompiledRuntime.native.test.tsx.compiled.cjs',
  })(localRequire, compiledModule, compiledModule.exports)
  return compiledModule.exports
}

test.each([
  ['ios', 'System'],
  ['android', 'sans-serif'],
] as const)('compiled text selects the system family on %s', async (os, family) => {
  const compiled = await executeCompiled(
    `
    import { Text } from 'thestralui/styling'
    import { html, style } from 'thestralui/dom'
    const families = ['heading', 'System']
    const heading = style({ fontFamily: 'heading' })
    export const Fixture = ({ system, index }) => <>
      <Text testID="fixed" color="red" fontFamily="body">A</Text>
      <Text testID="weighted" color="red" fontFamily="body" fontWeight="600">Label</Text>
      <Text testID="choice" color="red" fontFamily={system ? 'heading' : 'BrandSans'}>B</Text>
      <Text testID="domain" color="red" fontFamily={families[index % 2]}>C</Text>
      <html.span data-testid="dom" style={[heading]}>D</html.span>
      <Text testID="fallback" color="red" fontFamily="editor" fontWeight="400">E</Text>
      <Text testID="face" color="red" fontFamily="editor" fontWeight="700">F</Text>
      <Text testID="literalFace" color="red" fontFamily="editor" fontWeight="700" fontStyle="italic">G</Text>
    </>
    `,
    [],
    os,
    './tests/fixtures/native-fonts.config.cjs'
  )
  const Fixture = compiled.Fixture as ReactModule.ComponentType<{
    system: boolean
    index: number
  }>
  const system = render(<Fixture system index={0} />)
  expect(styleValue(findPrimitive(system, 'Text', 'weighted'), 'fontFamily')).toBe(
    os === 'android' ? undefined : family
  )
  expect(styleValue(findPrimitive(system, 'Text', 'weighted'), 'fontWeight')).toBe(600)

  for (const id of ['fixed', 'choice', 'domain', 'dom', 'fallback']) {
    expect(styleValue(findPrimitive(system, 'Text', id), 'fontFamily'), id).toBe(family)
  }
  expect(styleValue(findPrimitive(system, 'Text', 'face'), 'fontFamily')).toBe(
    'Editor-Bold'
  )
  expect(styleValue(findPrimitive(system, 'Text', 'literalFace'), 'fontFamily')).toBe(
    'System'
  )
  const custom = render(<Fixture system={false} index={1} />)
  expect(styleValue(findPrimitive(custom, 'Text', 'choice'), 'fontFamily')).toBe(
    'BrandSans'
  )
  expect(styleValue(findPrimitive(custom, 'Text', 'domain'), 'fontFamily')).toBe('System')
})

// The compiler keeps native shorthands. The runtime expands them to edge
// widths. Compare every edge, including any explicit override.
function hostStyle(styles: Record<string, unknown>[]) {
  if (!styles.length) return
  const result: Record<string, unknown> = Object.assign({}, ...styles)
  for (const key of ['padding', 'borderWidth']) {
    if (!(key in result)) continue
    for (const edge of ['Top', 'Bottom', 'Left', 'Right']) {
      const longhand = key === 'padding' ? 'padding' + edge : 'border' + edge + 'Width'
      if (!(longhand in result)) result[longhand] = result[key]
    }
    delete result[key]
  }
  return result
}

/** what a rendered host tree is, with the parts a comparison cannot see removed */
function hostTree(node: any): unknown {
  if (!node || typeof node !== 'object') return node
  if (Array.isArray(node)) return node.map(hostTree)
  const props: Record<string, unknown> = {}
  for (const key in node.props) {
    const value = node.props[key]
    // a handler and a ref are identities, not values: the two trees reach the
    // same host through a different number of components, so only their effect
    // is comparable (asserted below by pressing both)
    if (value === undefined || key === 'style' || typeof value === 'function') continue
    if (
      key === 'suppressHighlighting' &&
      (node.type === 'Text' || node.type === 'TextInput')
    )
      continue
    // RN consumes the ARIA alias and the native state as the same flag.
    if (key === 'aria-disabled' && value === node.props.accessibilityState?.disabled)
      continue
    props[key] = value
  }
  const styles = (
    Array.isArray(node.props?.style) ? node.props.style : [node.props?.style]
  )
    .flat(Number.POSITIVE_INFINITY)
    .filter(Boolean) as Record<string, unknown>[]
  return {
    type: node.type,
    props,
    style: hostStyle(styles),
    children: node.children ? node.children.map(hostTree) : node.children,
  }
}

function render(ui: ReactModule.ReactNode) {
  let renderer: ReactTestRenderer
  act(() => {
    renderer = create(
      ReactModule.createElement(
        ThestralUIProvider,
        { config, defaultTheme: 'light' },
        ui as ReactModule.ReactElement
      )
    )
  })
  return renderer!
}

test('native runtime tag matches compiled output', async () => {
  const compiled = await executeCompiled(`
    import { html } from 'thestralui/styling'
    export const Fixture = ({ onClick }) => (
      <html.main aria-label="fixture" data-testid="main" dir="rtl" padding={8}>
        <html.h1 color="red" data-testid="heading">Heading</html.h1>
        <html.div data-testid="clickable" onClick={onClick} />
        <html.img alt="Square" data-testid="image" height={20} src="square.png" width={20} />
        <html.input data-testid="field" disabled type="text" />
      </html.main>
    )
  `)

  // the extract pipeline flips THESTRALUI_TARGET while bundling configs; pin it
  // back so the runtime render below behaves like a real native bundle
  process.env.THESTRALUI_TARGET = 'native'

  const compiledClick = vi.fn()
  const runtimeClick = vi.fn()
  const compiledTree = render(
    ReactModule.createElement(compiled.Fixture!, { onClick: compiledClick })
  )
  const runtimeTree = render(
    <html.main aria-label="fixture" data-testid="main" dir="rtl" padding={8}>
      <html.h1 color="red" data-testid="heading">
        Heading
      </html.h1>
      <html.div data-testid="clickable" onClick={runtimeClick} />
      <html.img
        alt="Square"
        data-testid="image"
        height={20}
        src="square.png"
        width={20}
      />
      <html.input data-testid="field" disabled type="text" />
    </html.main>
  )

  expect(hostTree(runtimeTree.toJSON())).toEqual(hostTree(compiledTree.toJSON()))

  for (const tree of [runtimeTree, compiledTree]) {
    expect(
      findPrimitive(tree, 'TextInput', 'field').props.accessibilityState.disabled
    ).toBe(true)
  }
  expect(findPrimitive(runtimeTree, 'TextInput', 'field').props['aria-disabled']).toBe(
    true
  )
  expect(
    findPrimitive(runtimeTree, 'TextInput', 'field').props.suppressHighlighting
  ).toBe(true)
  expect(
    findPrimitive(compiledTree, 'TextInput', 'field').props.suppressHighlighting
  ).toBeUndefined()

  // The runtime frame adds this non-style default. The compiler only reads styles.
  expect(findPrimitive(runtimeTree, 'Text', 'heading').props.suppressHighlighting).toBe(
    true
  )
  expect(
    findPrimitive(compiledTree, 'Text', 'heading').props.suppressHighlighting
  ).toBeUndefined()
  for (const tree of [runtimeTree, compiledTree]) {
    const image = findPrimitive(tree, 'Image', 'image')
    expect(image.props.objectFit).toBeUndefined()
    expect(image.props.src).toBe('square.png')
    expect(styleValue(image, 'width')).toBe(20)
    expect(styleValue(image, 'height')).toBe(20)
  }

  for (const [renderer, onClick] of [
    [compiledTree, compiledClick],
    [runtimeTree, runtimeClick],
  ] as const) {
    const clickable = findPrimitive(renderer, 'Pressable', 'clickable')
    act(() => clickable.props.onPress({ nativeEvent: { pageX: 1, pageY: 2 } }))
    expect(onClick).toHaveBeenCalledOnce()
    expect(onClick.mock.calls[0]![0].type).toBe('click')
  }
})

test('compiled JSX and createElement literals render with inherited text styles', async () => {
  const compiled = await executeCompiled(`
    import { createElement } from 'react'
    import { html, style } from 'thestralui/dom'
    const parent = style({ color: 'red', fontSize: 20, lineHeight: 1.5 })
    export const TopLevel = <html.div style={parent}>top-level literal</html.div>
    export const JSXLiteral = () => <html.div style={parent}>jsx literal</html.div>
    export const CreateElementLiteral = () =>
      createElement(html.div, { style: parent }, 'createElement literal')
    export const Nested = () => (
      <html.div style={parent}>
        <html.span data-testid="nested" fontSize={10}>nested literal</html.span>
      </html.div>
    )
  `)

  const topLevel = compiled.TopLevel as unknown as ReactModule.ReactElement<{
    style: unknown
  }>
  expect(styleValue(topLevel, 'color')).toBe('red')
  expect(styleValue(topLevel, 'fontSize')).toBe(20)
  expect(styleValue(topLevel, 'lineHeight')).toBe(1.5)

  for (const name of ['JSXLiteral', 'CreateElementLiteral']) {
    let renderer: ReactTestRenderer
    act(() => {
      renderer = create(ReactModule.createElement(compiled[name]!))
    })
    const text = renderer!.root.findByType('Text' as any)
    expect(styleValue(text, 'color'), name).toBe('red')
    expect(styleValue(text, 'fontSize'), name).toBe(20)
    expect(styleValue(text, 'lineHeight'), name).toBe(30)
  }

  let nestedRenderer: ReactTestRenderer
  act(() => {
    nestedRenderer = create(ReactModule.createElement(compiled.Nested!))
  })
  const nested = findPrimitive(nestedRenderer!, 'Text', 'nested')
  expect(styleValue(nested, 'fontSize')).toBe(10)
  expect(styleValue(nested, 'lineHeight')).toBe(15)
})

test('a separately compiled Text leaf retains inherited semantic lineHeight', async () => {
  const compiled = await executeCompiled(
    `
      import { Text } from 'thestralui/styling'
      export const Leaf = () => <Text testID="leaf" fontSize={10}>leaf</Text>
    `,
    ['local/unsupported-target']
  )

  process.env.THESTRALUI_TARGET = 'native'
  const standalone = render(ReactModule.createElement(compiled.Leaf!))
  expect(
    styleValue(findPrimitive(standalone, 'Text', 'leaf'), 'lineHeight')
  ).toBeUndefined()

  const nested = render(
    <Text fontSize={20} lineHeight={1.5}>
      <compiled.Leaf />
    </Text>
  )
  expect(styleValue(findPrimitive(nested, 'Text', 'leaf'), 'lineHeight')).toBe(15)
})

test('the compiled native platform fixture renders hosts, styles and interaction', async () => {
  const compiled = await executeCompiled(`
    import { html, style } from 'thestralui/dom'
    const root = style({ backgroundColor: 'white', padding: 8 })
    const emphasized = style({ color: 'red', fontWeight: 'bold' })
    const activeStyle = style({ opacity: 0.5 })
    export const PlatformDOMFixture = ({ active, onClick }) => (
      <html.main aria-label="strict DOM fixture" data-testid="platform-main" style={root}>
        <html.h1 data-testid="platform-heading">Heading</html.h1>
        <html.button
          data-testid="platform-button"
          onClick={onClick}
          style={[emphasized, active && activeStyle]}
        >
          Press
        </html.button>
        <html.input aria-label="Name" data-testid="platform-input" type="text" />
        <html.img
          alt="Square"
          data-testid="platform-image"
          height={20}
          src="square.png"
          width={20}
        />
      </html.main>
    )
  `)
  const onClick = vi.fn()
  let renderer: ReactTestRenderer
  act(() => {
    renderer = create(
      ReactModule.createElement(compiled.PlatformDOMFixture!, {
        active: true,
        onClick,
      })
    )
  })

  const main = findPrimitive(renderer!, 'View', 'platform-main')
  const heading = findPrimitive(renderer!, 'Text', 'platform-heading')
  const button = findPrimitive(renderer!, 'Pressable', 'platform-button')
  const input = findPrimitive(renderer!, 'TextInput', 'platform-input')
  const image = findPrimitive(renderer!, 'Image', 'platform-image')
  expect(main.props.accessibilityLabel).toBe('strict DOM fixture')
  // 'white' stays a literal CSS color exactly like 'red' below: the old
  // rgba(255,255,255,1) expectation came from the v5 themes' `white` key,
  // which the sigil-less lookup resolved through the theme; v6 has no such key
  expect(styleValue(main, 'backgroundColor')).toBe('white')
  expect(styleValue(main, 'paddingTop')).toBe(8)
  expect(heading.props.role).toBe('heading')
  expect(button.props.role).toBe('button')
  expect(styleValue(button, 'color')).toBe('red')
  expect(styleValue(button, 'opacity')).toBe(0.5)
  expect(input.props.accessibilityLabel).toBe('Name')
  expect(image.props.alt).toBe('Square')

  act(() => button.props.onPress({ nativeEvent: { pageX: 1, pageY: 2 } }))
  expect(onClick).toHaveBeenCalledOnce()
})

test('compiled native mouse and scroll handlers coexist with runtime hover state', async () => {
  const compiled = await executeCompiled(`
    import { html, style } from 'thestralui/dom'
    const interactive = style({ opacity: '1 hover:0.5' })
    export const NativeEvents = (props) => (
      <html.div
        data-testid="native-events"
        onMouseDown={props.onMouseDown}
        onMouseEnter={props.onMouseEnter}
        onMouseLeave={props.onMouseLeave}
        onMouseOut={props.onMouseOut}
        onMouseOver={props.onMouseOver}
        onMouseUp={props.onMouseUp}
        onScroll={props.onScroll}
        style={interactive}
      />
    )
  `)
  const names = [
    'onMouseDown',
    'onMouseEnter',
    'onMouseLeave',
    'onMouseOut',
    'onMouseOver',
    'onMouseUp',
    'onScroll',
  ] as const
  const handlers = Object.fromEntries(names.map((name) => [name, vi.fn()]))
  let renderer: ReactTestRenderer
  act(() => {
    renderer = create(
      ReactModule.createElement(
        ThestralUIProvider,
        { config, defaultTheme: 'light' },
        ReactModule.createElement(compiled.NativeEvents!, handlers)
      )
    )
  })
  const styledHost = () =>
    renderer!.root.findAll((node) => styleValue(node, 'opacity') !== undefined).at(-1)!
  expect(styleValue(styledHost(), 'opacity')).toBe(1)

  const tree = renderer!
  for (const name of names) {
    act(() => findTestIDEvent(tree, 'native-events', name).props[name]({ type: name }))
    expect(handlers[name], name).toHaveBeenCalledOnce()
    if (name === 'onMouseEnter') {
      expect(styleValue(styledHost(), 'opacity')).toBe(0.5)
    }
    if (name === 'onMouseLeave') expect(styleValue(styledHost(), 'opacity')).toBe(1)
  }
})

test('compiled and runtime tags allow positive tabIndex to receive focus', async () => {
  const compiled = await executeCompiled(`
    import { html } from 'thestralui/styling'
    export const Fixture = ({ index }) => <html.div data-testid="row" tabIndex={index} />
  `)
  process.env.THESTRALUI_TARGET = 'native'
  const Fixture = compiled.Fixture as ReactModule.ComponentType<{ index: number }>
  for (const index of [3, 0, -1]) {
    const direct = render(<html.div data-testid="row" tabIndex={index} />)
    const transformed = render(<Fixture index={index} />)
    for (const tree of [direct, transformed]) {
      expect(findPrimitive(tree, 'View', 'row').props.focusable).toBe(index >= 0)
      act(() => tree.unmount())
    }
  }
})

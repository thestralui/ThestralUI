import { defaultConfig } from 'thestralui/presets/v6'
import {
  ComponentContext,
  createThestralUI,
  ThestralUIProvider,
  View,
  resolveSizing,
  useThemeName,
  useTheme,
} from 'thestralui/styling'
import { Button, ListItem, Surface } from 'thestralui'
import {
  act,
  create,
  type ReactTestRenderer,
  type ReactTestInstance,
} from 'react-test-renderer'
import { createElement, useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const config = createThestralUI({
  ...defaultConfig,
  themes: {
    ...defaultConfig.themes,
    light: { ...defaultConfig.themes.light, color: '#111222' },
    dark: { ...defaultConfig.themes.dark, color: '#ffeecc' },
  },
})
let tree: ReactTestRenderer | undefined
async function mount(child: React.ReactNode) {
  const app = (
    <ThestralUIProvider config={config} defaultTheme="light">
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
})
const style = (node: ReactTestInstance) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))
const host = (root: ReactTestInstance, id: string) =>
  root.find((n) => typeof n.type === 'string' && n.props.testID === id)
function Icon(props: Record<string, unknown>) {
  return createElement('row-icon', props)
}
function Name() {
  return createElement('name-probe', { name: useThemeName() })
}
const icon = (root: ReactTestInstance) => root.findByType('row-icon' as never).props
const label = (root: ReactTestInstance, text: string) =>
  root.find((n) => typeof n.type === 'string' && n.children.includes(text))
async function rowLayout(props: Record<string, unknown>) {
  const root = await mount(<ListItem testID="row" title="Account" {...props} />)
  const frame = host(root, 'row')
  await act(async () =>
    frame.props.onLayout?.({
      nativeEvent: { layout: { width: 90, height: 48, x: 0, y: 0 } },
    })
  )
  return style(frame)
}

test('the icon follows the authored button color and disabled foreground', async () => {
  const root = await mount(
    <Button icon={<Icon />} color="#123456">
      Save
    </Button>
  )
  expect(icon(root).color).toBe('#123456')
  await mount(
    <Button icon={<Icon />} disabled>
      Save
    </Button>
  )
  expect(icon(root).color).toEqual(style(label(root, 'Save')).color)
})

test('conditional Button icon size matches the active size rung', async () => {
  const root = await mount(
    <Button {...{ size: 'sm native:xl' }} icon={<Icon />}>
      Save
    </Button>
  )
  expect(icon(root).size).toBe(resolveSizing('xl')!.icon)
})

test('conditional ListItem icon size matches the active size rung', async () => {
  const root = await mount(
    <ListItem {...{ size: 'sm native:xl' }} icon={<Icon />}>
      Save
    </ListItem>
  )
  expect(icon(root).size).toBe(resolveSizing('xl')!.icon)
})

test('a narrow checked-only row protects its caption from the trailing accessory', async () => {
  expect((await rowLayout({ checked: true })).flexDirection).toBe('column')
})

test('a native icon-only title names the action', async () => {
  const root = await mount(<Button testID="action" title="Refresh" icon={<Icon />} />)
  const props = host(root, 'action').props
  expect(props.accessibilityLabel ?? props['aria-label']).toBe('Refresh')
})

test('a standalone zero remains visible in both list text slots', async () => {
  for (const props of [{ title: 0 }, { subTitle: 0 }]) {
    const root = await mount(<ListItem {...props} />)
    expect(
      root.findAll((n) => typeof n.type === 'string' && n.children.includes('0'))
    ).toHaveLength(1)
  }
})

test('a narrow row can move the leading icon and check away from the caption', async () => {
  expect((await rowLayout({ icon: <Icon />, checked: true })).flexDirection).toBe(
    'column'
  )
})

test('the localized narrow action can grow vertically and wrap to fit', async () => {
  const root = await mount(
    <Button testID="action" width={72}>
      Einstellungen speichern
    </Button>
  )
  const frame = style(host(root, 'action')),
    text = label(root, 'Einstellungen speichern')
  expect(frame.height ?? 'auto').toBe('auto')
  expect(text.props.numberOfLines).toBeUndefined()
  expect(style(text)).toMatchObject({ flexShrink: 1, minWidth: 0 })
})

if (android)
  test('a multiline Hindi caption is not constrained by a fixed-height Android button', async () => {
    const root = await mount(
      <Button testID="action" width={88}>
        बदलाव सहेजें
      </Button>
    )
    const text = label(root, 'बदलाव सहेजें')
    expect(style(host(root, 'action')).height ?? 'auto').toBe('auto')
    expect(text.props.numberOfLines).toBeUndefined()
    expect(style(text).flexGrow).toBe(1)
  })

test('transformed captions use the full available title width', async () => {
  const root = await mount(<Button textTransform="uppercase">straße</Button>)
  const title = label(root, 'straße')
  expect(style(title)).toMatchObject({
    flexGrow: 1,
    textAlign: 'center',
    textTransform: 'uppercase',
  })
})

test('list titles have an unconstrained native row height', async () => {
  const root = await mount(
    <ComponentContext.Provider largeText>
      <ListItem testID="row" size="xl" title="Language and accessibility preferences" />
    </ComponentContext.Provider>
  )
  const frame = style(host(root, 'row'))
  expect(frame.height ?? 'auto').toBe('auto')
  expect(frame.maxHeight).toBeUndefined()
  expect(
    label(root, 'Language and accessibility preferences').props.numberOfLines
  ).toBeUndefined()
})

test('a local palette and the requested surface level compose', async () => {
  const root = await mount(
    <Surface theme={'blue' as never} level={2}>
      <Name />
    </Surface>
  )
  expect(root.findByType('name-probe' as never).props.name).toContain('level2')
})

test('inserting a title does not remount an existing interactive child', async () => {
  let mounts = 0
  function Field() {
    const [id] = useState(() => ++mounts)
    return <View testID={'field-' + id} />
  }
  const scene = (title?: string) => (
    <ListItem title={title}>
      <Field />
    </ListItem>
  )
  await mount(scene())
  await mount(scene('Heading'))
  expect(mounts).toBe(1)
})

test('drawn actions yield horizontal space to adjacent controls', async () => {
  const root = await mount(<Button testID="action">Localized action label</Button>)
  expect(style(host(root, 'action')).flexShrink).toBe(1)
})

test('a named list icon size reads the icon scale', async () => {
  const root = await mount(<ListItem icon={<Icon />} iconSize="xl" title="Save" />)
  expect(icon(root).size).toBe(resolveSizing('xl')!.icon)
})

test('generated list captions follow the styled title and subtitle scale', async () => {
  const root = await mount(<ListItem title="Heading" subTitle="Description" size="xl" />)
  expect(style(label(root, 'Heading')).fontSize).toBeGreaterThan(
    style(label(root, 'Description')).fontSize
  )
})

test('equivalent adjacent string runs use the same checked label layout', async () => {
  const renderTitle = async (children: React.ReactNode, onPress?: () => void) => {
    const root = await mount(
      <ListItem checked onPress={onPress}>
        {children}
      </ListItem>
    )
    let parent = label(root, 'Some text').parent
    while (parent && typeof parent.type !== 'string') parent = parent.parent
    return style(parent!).flexGrow
  }
  expect(await renderTitle(['Some ', 'text'])).toEqual(await renderTitle('Some text'))
  const press = vi.fn()
  expect(await renderTitle(['Some ', 'text'], press)).toEqual(
    await renderTitle('Some text', press)
  )
})

test('prop icons receive the list item theme', async () => {
  function Ink() {
    return createElement('ink-probe', { ink: useTheme().color?.val })
  }
  const root = await mount(
    <ListItem theme="dark" title="Settings" icon={<Icon />}>
      <Ink />
    </ListItem>
  )
  expect(icon(root).color).toEqual(root.findByType('ink-probe' as never).props.ink)
})

test('pass-through surfaces do not install a relative theme', async () => {
  const root = await mount(
    <Surface passThrough level={2}>
      <Name />
    </Surface>
  )
  expect(root.findByType('name-probe' as never).props.name).toBe('light')
})

import { pressEvent } from '@thestralui/test-native/pressEvent'
import { Anchor, Label, Checkbox, Field, Input, Paragraph } from 'thestralui'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { registerFocusable } from 'thestralui/unstyled'
import { PortalProvider } from 'thestralui/unstyled'
import { Alert, Linking } from 'react-native'
import { wrapChildrenInText } from '@thestralui/ui/components/typography/text/index'
import { createRef, isValidElement } from 'react'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text, View } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, test, expect, vi } from 'vitest'
vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
let tree: ReactTestRenderer | undefined
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})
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
function host(id = 'target') {
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
function flat(id = 'target') {
  return Object.assign({}, ...[host(id).props.style].flat(Infinity))
}

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
  Alert: { alert: vi.fn() },
  Linking: { openURL: vi.fn().mockResolvedValue(undefined) },
}))
const config = createThestralUI(defaultConfig)
test('split captions assign one identity and ref across fragments', () => {
  const ref = createRef()
  const runs = wrapChildrenInText(Text, {
    children: ['First', <View key="icon" />, <>Middle</>, 'End'],
    textProps: { id: 'caption', nativeID: 'single', ref, color: 'red' } as never,
  })
  const props = (
    runs.flatMap((n) =>
      isValidElement<{ children?: React.ReactNode }>(n) && Array.isArray(n.props.children)
        ? n.props.children
        : n
    ) as React.ReactElement<Record<string, unknown>>[]
  )
    .filter((n) => n.type === Text)
    .map((n) => n.props)
  expect(props.map((p) => p.color)).toEqual(['red', 'red', 'red'])
  for (const key of ['ref', 'id', 'nativeID'])
    expect(props.filter((p) => p[key] != null)).toHaveLength(1)
})
test('zero spacing replaces the wrapper default', () => {
  const [run] = wrapChildrenInText(
    Text,
    { children: 'No gap', letterSpacing: 0 },
    { letterSpacing: 4 }
  )
  expect(isValidElement<{ letterSpacing: number }>(run) && run.props.letterSpacing).toBe(
    0
  )
})
test('passive captions do not intercept presses', async () => {
  await mount(<Label testID="target">Caption</Label>)
  const p = host().props
  expect(p.onPress ?? p.onResponderRelease).toBeUndefined()
})
test('passive captions do not advertise a button', async () => {
  await mount(<Label testID="target">Caption</Label>)
  expect(host().props.role ?? host().props.accessibilityRole).not.toBe('button')
})
test('field and linked labels remain text when pressing them forwards focus', async () => {
  await mount(
    <>
      <Field>
        <Field.Label testID="caption">New display name</Field.Label>
        <Input testID="editor" />
      </Field>
      <Label htmlFor="city" testID="linked">
        City
      </Label>
      <Input id="city" />
      <Field>
        <Field.Label testID="custom" accessibilityRole="link">
          Details
        </Field.Label>
      </Field>
    </>
  )
  for (const id of ['caption', 'linked']) {
    const props = host(id).props
    expect(props.role ?? props.accessibilityRole, id).toBe('text')
    expect(props.onPress ?? props.onResponderRelease, id).toBeTypeOf('function')
  }
  const editor = host('editor').props
  expect(editor.accessibilityLabel ?? editor['aria-label']).toBe('New display name')
  const caption = flat('caption')
  expect(caption.minWidth).toBe(android ? 48 : 44)
  expect(caption.minHeight).toBe(android ? 48 : 20)
  if (!android) {
    const { top, bottom } = host('caption').props.hitSlop
    expect(caption.minHeight + top + bottom).toBe(44)
  }
  const custom = host('custom').props
  expect(custom.role ?? custom.accessibilityRole).toBe('link')
})
test('a closed select updates a styled label even when its text stays the same', async () => {
  const scene = (fontSize: number) => (
    <PortalProvider shouldAddRootHost>
      <Select value="apple">
        <Select.Trigger>
          <Select.Value />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="apple">
              <Select.ItemText>
                <Text testID="target" fontSize={fontSize}>
                  Apple
                </Text>
              </Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
    </PortalProvider>
  )
  await mount(scene(15))
  const sizes = () =>
    tree!.root
      .findAll((n) => typeof n.type === 'string' && n.props.testID === 'target')
      .map((n) => Object.assign({}, ...[n.props.style].flat(Infinity)).fontSize)
  expect(new Set(sizes())).toEqual(new Set([15]))
  await mount(scene(22))
  expect(new Set(sizes())).toEqual(new Set([22]))
})
test('a long caption can shrink next to a control', async () => {
  await mount(<Label testID="target">A caption with several long words</Label>)
  expect(flat()).toMatchObject({ minWidth: 0, flexShrink: 1 })
})
test('a caption keeps its external native identifier', async () => {
  await mount(
    <Label testID="target" nativeID="external">
      Caption
    </Label>
  )
  expect(host().props.nativeID).toBe('external')
})
if (!android)
  test('iOS centers linked text in its touch target as lines wrap and scale', async () => {
    const onTextLayout = vi.fn()
    await mount(
      <Label testID="target" htmlFor="reviewed" onTextLayout={onTextLayout}>
        Reviewed
      </Label>
    )
    for (const heights of [[16], [20, 20], [54, 54], [20]]) {
      let top = 0
      const lines = heights.map((height) => {
        const y = top
        top += height
        return { height, y }
      })
      const event = { nativeEvent: { lines } }
      await act(async () => host().props.onTextLayout(event))
      expect(onTextLayout).toHaveBeenLastCalledWith(event)
      const style = flat()
      expect(style).toMatchObject({ minWidth: 44, minHeight: 44, flexShrink: 1 })
      const inset = Math.max(0, (44 - top) / 2)
      expect(style.paddingTop ?? 0).toBe(inset)
      expect(style.paddingBottom ?? 0).toBe(inset)
    }
  })
test('a held caption cannot activate a replacement row', async () => {
  const focus = vi.fn()
  const remove = registerFocusable('replacement', { focus })
  const row = (htmlFor: string) => (
    <Label htmlFor={htmlFor} testID="target">
      Name
    </Label>
  )
  try {
    await mount(row('old'))
    const old = host()
    await act(async () => old.props.onResponderGrant(pressEvent()))
    await mount(row('replacement'))
    await act(async () => host().props.onResponderRelease?.(pressEvent()))
    expect(focus).not.toHaveBeenCalled()
    expect(host() === old).toBe(false)
  } finally {
    remove()
  }
})
test('a wrapped checkbox activates when the caption is pressed', async () => {
  const onCheckedChange = vi.fn()
  await mount(
    <Label testID="target">
      Email <Checkbox onCheckedChange={onCheckedChange} />
    </Label>
  )
  await act(async () => {
    host().props.onResponderGrant(pressEvent())
    host().props.onResponderRelease(pressEvent())
  })
  expect(onCheckedChange).toHaveBeenCalledWith(true)
})
if (android)
  test('linked captions and links keep their minimum Android target', async () => {
    await mount(
      <>
        <Label testID="label" htmlFor="name">
          Name
        </Label>
        <Anchor testID="link" href="#a">
          A
        </Anchor>
      </>
    )
    for (const id of ['label', 'link'])
      expect(flat(id)).toMatchObject({ minWidth: 48, minHeight: 48 })
  })
if (android)
  test('inline links retain the reader action and accessible name', async () => {
    await mount(
      <Paragraph>
        See{' '}
        <Anchor testID="target" href="https://example.org">
          Guide
        </Anchor>
      </Paragraph>
    )
    const p = host().props
    expect(p.accessibilityActions).toContainEqual({ name: 'activate' })
    expect(p.accessibilityLabel ?? p['aria-label']).toBe('Guide')
    expect(flat()).toMatchObject({ minWidth: 48, minHeight: 48 })
  })
if (android)
  test('Android links expose keyboard activation on the focusable host', async () => {
    const onPress = vi.fn()
    await mount(
      <Anchor testID="target" onPress={onPress} href="https://example.org">
        Guide
      </Anchor>
    )
    const p = host().props
    expect(p.focusable).toBe(true)
    await act(async () => p.onClick?.(pressEvent()))
    expect(onPress).toHaveBeenCalledOnce()
  })
test('an unsuccessful native link reports the failure without exposing its destination', async () => {
  await mount(
    <Anchor testID="target" href="#internal">
      More
    </Anchor>
  )
  vi.mocked(Linking.openURL).mockRejectedValueOnce(new Error('Unsupported #internal'))
  vi.mocked(Alert.alert).mockClear()
  await act(async () => {
    host().props.onResponderGrant(pressEvent())
    host().props.onResponderRelease(pressEvent())
  })
  expect(Alert.alert).toHaveBeenCalledWith('Unable to open this link.')
  expect(JSON.stringify(vi.mocked(Alert.alert).mock.calls)).not.toContain('#internal')
})

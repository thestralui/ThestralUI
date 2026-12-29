import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { Anchor, Field, Input, Label, TextArea } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const screen = vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
  return { fontScale: 1, scale: 2, width: 412, height: 900 }
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  useWindowDimensions: () => screen,
}))

const config = createThestralUI(defaultConfig)
let tree: ReactTestRenderer
afterEach(async () => {
  screen.fontScale = 1
  await act(async () => tree?.unmount())
})

async function mount(children: React.ReactNode) {
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="dark">
        {children}
      </ThestralUIProvider>
    )
  })
  return tree.root
}

const style = (node: { props: { style?: unknown } }) =>
  Object.assign({}, ...[node.props.style].flat(Infinity))

test('native TextArea resets elevation before forwarding to AndroidTextInput', async () => {
  const root = await mount(
    <>
      <TextArea native elevation="unset" aria-label="Save" />
      <TextArea native elevation={3} aria-label="Archive" />
    </>
  )
  const [reset, raised] = root.findAllByType('TextInput' as never)
  expect(reset.props.elevation).not.toBe('unset')
  expect(style(reset).elevation ?? 0).toBe(0)
  expect(raised.props.elevation ?? style(raised).elevation).toBe(3)
})

test('Material input leaves room for a scaled line and the field insets', async () => {
  screen.fontScale = 2
  const root = await mount(<Input native defaultValue="Save" />)
  expect(
    style(root.findByType('MaterialTextFieldView' as never)).height
  ).toBeGreaterThanOrEqual(77)
})

test('linked labels and anchors own their full Android target in a dark field', async () => {
  const root = await mount(
    <>
      <Label htmlFor="name" testID="linked">
        Name
      </Label>
      <Input id="name" />
      <Anchor href="#record" testID="link">
        Save
      </Anchor>
      <Field>
        <Field.Label testID="label">Name</Field.Label>
        <Field.Description testID="help">Your full name</Field.Description>
      </Field>
    </>
  )
  const host = (id: string) =>
    root.find((node) => typeof node.type === 'string' && node.props.testID === id)
  for (const id of ['linked', 'link', 'label']) {
    expect(style(host(id))).toMatchObject({ minHeight: 48, minWidth: 48 })
  }
  const color = style(host('linked')).color
  expect(color).toBeTruthy()
  for (const id of ['label', 'help']) expect(style(host(id)).color).toEqual(color)
})

test('the Android layout contains the editor at double text size', async () => {
  screen.fontScale = 2
  const root = await mount(
    <>
      <Label htmlFor="save">Save</Label>
      <Input id="save" aria-label="Save" />
      <Input allowFontScaling={false} />
      <Input maxFontSizeMultiplier={1.5} />
    </>
  )
  const [scaled, fixed, capped] = root.findAllByType('TextInput' as never)
  expect(style(scaled).minHeight).toBeGreaterThanOrEqual(57)
  expect(style(fixed).minHeight).toBe(48)
  expect(style(capped).minHeight).toBeLessThan(style(scaled).minHeight)
})

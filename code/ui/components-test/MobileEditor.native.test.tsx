import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Input, TextArea } from '@thestralui/input'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
import { createRef, createElement } from 'react'

vi.hoisted(() => {
  require('react-native').Platform.OS = process.env.TEST_NATIVE_PLATFORM ?? 'ios'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const system = android ? 'MaterialTextFieldView' : 'SystemInputView'
let tree: ReactTestRenderer | undefined
async function mount(child: React.ReactNode) {
  const app = (
    <ThestralUIProvider config={config} defaultTheme="dark">
      {child}
    </ThestralUIProvider>
  )
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app)
  })
  return tree!.root
}

async function editor(props: Record<string, unknown> = {}) {
  const root = await mount(<Input native {...props} />)
  return root.find((node) => node.type === system || node.type === 'TextInput').props
}

function flat(props: Record<string, unknown>): Record<string, any> {
  return Object.assign({}, ...[props.style].flat(Infinity))
}

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('fractional step base keeps the decimal keyboard', async () => {
  const input = await editor({ type: 'number', step: 1, min: 0.5 })
  expect(input.configuration?.keyboardType ?? input.keyboardType).toBe('decimal-pad')
})

test('asChild uses the supplied editor host', async () => {
  const root = await mount(
    <Input native asChild>
      {createElement('custom-editor')}
    </Input>
  )
  expect(root.findAllByType('custom-editor' as never)).toHaveLength(1)
})

test('a noninteractive editor passes touches to the next layer', async () => {
  const input = await editor({ pointerEvents: 'none' })
  expect(input.pointerEvents ?? flat(input).pointerEvents).toBe('none')
})

test('an explicit submit policy stays on the focused editor', async () => {
  expect(await editor({ submitBehavior: 'submit', blurOnSubmit: false })).toMatchObject({
    submitBehavior: 'submit',
    blurOnSubmit: false,
  })
})

test('a multiline editor resolves flat geometry and line height', async () => {
  const input = await editor({ rows: 4, width: 120, lineHeight: '20px' })
  expect(flat(input)).toMatchObject({ width: 120, height: 80 })
})

test('the decorated field follows the provider scheme', async () => {
  const props = await editor()
  expect(android ? props.configuration.dark : props.configuration.scheme).toBe(
    android ? true : 'dark'
  )
})

test('native onLayout reaches the application', async () => {
  const onLayout = vi.fn()
  const props = await editor({ onLayout })
  props.onLayout({ nativeEvent: { layout: { width: 40, height: 20, x: 0, y: 0 } } })
  expect(onLayout).toHaveBeenCalledOnce()
})

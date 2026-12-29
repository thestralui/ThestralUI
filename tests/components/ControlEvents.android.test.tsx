import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { registerFocusable } from 'thestralui/unstyled'
import { Label } from '@thestralui/ui/components/typography/label/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer
async function render(child: React.ReactNode) {
  await act(async () => {
    tree = create(<ThestralUIProvider config={config}>{child}</ThestralUIProvider>)
  })
  return tree.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
})

test('a label respects press cancellation before activating the associated control', async () => {
  const focus = vi.fn()
  const release = registerFocusable('target', { focus })
  try {
    const root = await render(
      <Label
        testID="caption"
        htmlFor="target"
        onPress={(event) => event.preventDefault()}
      >
        Name
      </Label>
    )
    const handler = root
      .findAll(
        (node) =>
          node.props.testID === 'caption' && typeof node.props.onPress === 'function'
      )
      .at(-1)!.props.onPress
    const event = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true
      },
    }
    await act(async () => handler(event))
    expect(event.defaultPrevented).toBe(true)
    expect(focus).not.toHaveBeenCalled()
  } finally {
    release()
  }
})

test('switch owns the rendered value while native listeners observe accepted events', async () => {
  const change = vi.fn()
  const nativeChange = vi.fn()
  const root = await render(
    <Switch
      native
      checked={false}
      onCheckedChange={change}
      nativeProps={{ value: true, onValueChange: nativeChange }}
    />
  )
  const host = root.findByType('MaterialInputView' as never)
  expect(host.props.configuration.value).toBe('false')
  await act(async () => host.props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(change).toHaveBeenCalledWith(true)
  expect(nativeChange).toHaveBeenCalledWith(true)
  expect(host.props.configuration.value).toBe('false')
})

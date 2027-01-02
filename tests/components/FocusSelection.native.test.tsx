import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { pressEvent } from '@thestralui/test-native/pressEvent'
import { Field, Input as StyledInput, Label } from 'thestralui'
import { CodeInput } from 'thestralui/code-input'
import { CurrencyField, NumberField } from 'thestralui/number-field'
import { PhoneField } from 'thestralui/phone-field'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { focusFocusable, registerFocusable, useFocusable } from 'thestralui/unstyled'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { Dimensions } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
const handle = { focus: vi.fn(), setSelection: vi.fn() }
async function render(child: React.ReactNode, node: object = handle) {
  const screen = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(screen)
    else tree = create(screen, { createNodeMock: () => node })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.clearAllMocks()
})
function Editor({
  value,
  id,
  defaultValue,
}: {
  value?: string
  id: string
  defaultValue?: string
}) {
  const { ref } = useFocusable({ isInput: true, props: { id, value, defaultValue } })
  return <input ref={ref} />
}
test('selection is opt-in for a registered focusable', () => {
  const focus = vi.fn(),
    focusAndSelect = vi.fn()
  const dispose = registerFocusable('recipient', { focus, focusAndSelect })
  try {
    focusFocusable('recipient')
    expect.soft(focus).toHaveBeenCalledOnce()
    expect.soft(focusAndSelect).not.toHaveBeenCalled()
    focusFocusable('recipient', true)
    expect(focusAndSelect).toHaveBeenCalledOnce()
  } finally {
    dispose()
  }
})
test('selection uses the current controlled length and recycled default text', async () => {
  await render(<Editor id="recipient" value="A" />)
  await render(<Editor id="recipient" value="Lauren" />)
  focusFocusable('recipient', true)
  expect.soft(handle.setSelection).toHaveBeenLastCalledWith(0, 6)
  await render(<Editor id="sender" defaultValue="Alex" />)
  focusFocusable('sender', true)
  expect(handle.setSelection).toHaveBeenLastCalledWith(0, 4)
})
test('custom editors can own the selection operation', async () => {
  const focusAndSelect = vi.fn()
  await render(<Editor id="recipient" value="Tom" />, { ...handle, focusAndSelect })
  focusFocusable('recipient', true)
  expect(focusAndSelect).toHaveBeenCalledOnce()
  expect(handle.setSelection).not.toHaveBeenCalled()
})
test('the public input selects the current contents on request', async () => {
  await render(<Input id="recipient" value="Lauren" />)
  await act(async () => focusFocusable('recipient', true))
  expect(handle.setSelection).toHaveBeenCalledWith(0, 6)
})

test('linked labels focus Field editors once and selection spans the displayed text', async () => {
  async function check(editor: React.ReactElement, displayed: string) {
    await render(
      <>
        <Label htmlFor="recipient" testID="linked">
          Recipient
        </Label>
        <Field>{editor}</Field>
      </>
    )
    const { props } = tree!.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'linked'
    )
    handle.focus.mockClear()
    handle.setSelection.mockClear()
    await act(async () => {
      props.onResponderGrant(pressEvent())
      props.onResponderRelease(pressEvent())
    })
    expect(handle.focus, displayed).toHaveBeenCalledOnce()
    expect(handle.setSelection, displayed).not.toHaveBeenCalled()
    await act(async () => focusFocusable('recipient', true))
    expect(handle.setSelection, displayed).toHaveBeenCalledExactlyOnceWith(
      0,
      displayed.length
    )
  }
  const props = { id: 'recipient', label: 'Recipient', locale: 'en-US' }
  await check(<StyledInput id="recipient" value="12" suffix="km" />, '12')
  await check(<CodeInput {...props} value="012" />, '012')
  await check(<NumberField {...props} value="1234" />, '1,234')
  await check(<CurrencyField {...props} currency="USD" value="1.25" />, '$1.25')
  await check(<PhoneField {...props} native value="+12025550123" />, '(202) 555-0123')
})

test('enlarged formatted editors wrap all digits and keep their keyboard and submit action', async () => {
  const dimensions = vi.spyOn(Dimensions, 'get').mockReturnValue({
    ...Dimensions.get('window'),
    fontScale: 3.57,
  })
  try {
    await render(
      <>
        <CurrencyField
          testID="price"
          native
          label="Amount"
          locale="en-IN"
          currency="INR"
          value="123456.70"
        />
        <PhoneField
          testID="office"
          native
          label="Office"
          defaultCountry="GB"
          value="+442079460958"
        />
      </>
    )
    for (const [id, inputMode] of [
      ['price', 'decimal'],
      ['office', 'tel'],
    ]) {
      const editor = tree!.root.find(
        (node) => typeof node.type === 'string' && node.props.testID === id
      )
      expect(editor.props).toMatchObject({
        inputMode,
        multiline: true,
        scrollEnabled: false,
        submitBehavior: 'blurAndSubmit',
      })
      expect(editor.props.numberOfLines).toBeUndefined()
    }
  } finally {
    dimensions.mockRestore()
  }
})

test('a multiline placeholder identical to the label is spoken once on iPhone', async () => {
  const android = process.env.TEST_NATIVE_PLATFORM === 'android'
  for (const value of ['', '123']) {
    await render(
      <Input
        multiline
        testID="phone"
        aria-label="Mobile number"
        placeholder="Mobile number"
        value={value}
      />
    )
    const { props } = tree!.root.find(
      (node) => typeof node.type === 'string' && node.props.testID === 'phone'
    )
    expect(props.placeholder).toBe('Mobile number')
    expect(props['aria-label'] ?? props.accessibilityLabel).toBe(
      !android && value === '' ? '' : 'Mobile number'
    )
  }
})

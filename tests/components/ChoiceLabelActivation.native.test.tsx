import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { focusFocusable } from 'thestralui/unstyled'
import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a label selects a mixed drawn checkbox', () => {
  const onCheckedChange = vi.fn()
  mount(
    <Checkbox
      defaultChecked="indeterminate"
      id="mixed"
      onCheckedChange={onCheckedChange}
    />
  )
  act(() => focusFocusable('mixed'))
  expect(onCheckedChange).toHaveBeenCalledWith(true)
})
test('a disabled radio rejects a label press', () => {
  const onValueChange = vi.fn()
  mount(
    <RadioGroup onValueChange={onValueChange}>
      <RadioGroup.Item id="locked" disabled value="no" />
    </RadioGroup>
  )
  act(() => focusFocusable('locked'))
  expect(onValueChange).not.toHaveBeenCalled()
})

test.each([false, true])(
  'focus-only requests target the checkbox without activating it, system=%s',
  (native) => {
    const focus = vi.fn(),
      change = vi.fn()
    render(
      <ThestralUIProvider config={config}>
        <Checkbox native={native} id="updates" onCheckedChange={change} />
      </ThestralUIProvider>,
      { createNodeMock: () => ({ focus }) }
    )
    act(() => focusFocusable('updates', false))
    expect(focus).toHaveBeenCalledOnce()
    expect(change).not.toHaveBeenCalled()
  }
)

test('a label press on the selected radio does not repeat the change', () => {
  const onValueChange = vi.fn()
  mount(
    <RadioGroup value="yes" onValueChange={onValueChange}>
      <RadioGroup.Item id="current" value="yes" />
    </RadioGroup>
  )
  act(() => focusFocusable('current'))
  expect(onValueChange).not.toHaveBeenCalled()
})

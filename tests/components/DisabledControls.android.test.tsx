import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { Checkbox, CheckboxContext } from '@thestralui/ui/components/forms/checkbox/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { useSwitch } from '@thestralui/ui/components/forms/switch/switch.headless'
import { focusFocusable } from 'thestralui/unstyled'
import { Button, Fieldset, Input } from 'thestralui'
import { Form } from '@thestralui/ui/components/forms/form/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { useContext, useLayoutEffect, type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function render(child: ReactNode) {
  const app = <ThestralUIProvider config={config}>{child}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(app)
    else tree = create(app, { createNodeMock: () => ({}) })
  })
  return tree!.root
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
})

test('the drawn checkbox exposes its disabled state to descendants and assistive technology', async () => {
  let disabled: boolean | undefined
  function Indicator() {
    const context = useContext(CheckboxContext)
    useLayoutEffect(() => {
      disabled = context.disabled
    }, [context])
    return null
  }
  const root = await render(
    <Checkbox testID="terms" disabled>
      <Indicator />
    </Checkbox>
  )
  const host = root.find(
    (node) => typeof node.type === 'string' && node.props.testID === 'terms'
  )
  expect(disabled).toBe(true)
  expect(host.props.accessibilityState?.disabled ?? host.props['aria-disabled']).toBe(
    true
  )
})

test.each([
  { nativeProps: { disabled: true } },
  { disabled: true, nativeProps: { disabled: false } },
  { accessibilityState: { disabled: true } },
  { 'aria-disabled': true },
  { nativeProps: { accessibilityState: { disabled: true } } },
])('native switch rejects label and native edits for %o', async (inactive) => {
  const change = vi.fn()
  const root = await render(
    <Switch native id="alerts" {...inactive} onCheckedChange={change} />
  )
  await act(async () => focusFocusable('alerts'))
  expect(change).not.toHaveBeenCalled()
  const host = root.findByType('MaterialInputView' as never)
  expect(host.props.configuration.disabled).toBe(true)
  await act(async () => host.props.onInputChange({ nativeEvent: { value: 'true' } }))
  expect(change).not.toHaveBeenCalled()

  // The same label must reach the mounted switch once it is enabled.
  await render(<Switch native id="alerts" onCheckedChange={change} />)
  await act(async () => focusFocusable('alerts'))
  expect(change).toHaveBeenCalledExactlyOnceWith(true)
})

test('a disabled headless switch never changes through a custom press target', async () => {
  const change = vi.fn()
  let press: (() => void) | undefined
  function CustomSwitch() {
    const { switchProps } = useSwitch({ disabled: true }, [false, change], null)
    useLayoutEffect(() => {
      press = () => switchProps.onPress?.({} as never)
    }, [switchProps])
    return null
  }
  await render(<CustomSwitch />)
  await act(async () => press?.())
  expect(change).not.toHaveBeenCalled()
})

test('a disabled outer fieldset governs controls across intervening views and nested fieldsets', async () => {
  const change = vi.fn()
  const scene = (locked: boolean) => (
    <Fieldset disabled={locked}>
      <View>
        <Fieldset disabled={false}>
          <Input native disabled={false} onChangeText={change} />
          <Switch native id="updates" onCheckedChange={change} />
          <Checkbox native id="confirm" onCheckedChange={change} />
        </Fieldset>
      </View>
    </Fieldset>
  )
  const root = await render(scene(true))
  const editor = () => root.findByType('MaterialTextFieldView' as never)
  const controls = () => root.findAllByType('MaterialInputView' as never)
  expect(editor().props.configuration.disabled).toBe(true)
  expect(controls().map((control) => control.props.configuration.disabled)).toEqual([
    true,
    true,
  ])
  await act(async () => {
    editor().props.onInputChange({ nativeEvent: { value: 'hello' } })
    focusFocusable('updates')
    focusFocusable('confirm')
  })
  expect(change).not.toHaveBeenCalled()
  await render(scene(false))
  await act(async () => editor().props.onInputChange({ nativeEvent: { value: 'hello' } }))
  expect(change).toHaveBeenCalledWith('hello')
})

test('fieldset state reaches platform radio, slider and picker actions', async () => {
  const change = vi.fn()
  const scene = (disabled: boolean) => (
    <Fieldset disabled={disabled}>
      <RadioGroup native onValueChange={change}>
        <RadioGroup.Item value="a" id="first" />
      </RadioGroup>
      <Slider native defaultValue={[2]} onValueChange={change} />
      <Select native id="picker" onValueChange={change} onOpenChange={change}>
        <Select.Trigger disabled={false} />
        <Select.Item value="a">Apple</Select.Item>
      </Select>
    </Fieldset>
  )
  const root = await render(scene(true))
  const states = () =>
    root
      .findAllByType('MaterialInputView' as never)
      .map(({ props }) => props.configuration.disabled ?? false)
  expect(states()).toEqual([true, true, true])
  await act(async () => {
    focusFocusable('first')
    focusFocusable('picker')
  })
  expect(change).not.toHaveBeenCalled()
  await render(scene(false))
  expect(states()).toEqual([false, false, false])
  await act(async () => focusFocusable('first'))
  expect(change).toHaveBeenCalledWith('a')
})

test('disabled fieldsets block form triggers and drawn actions', async () => {
  const submit = vi.fn()
  const root = await render(
    <Form onSubmit={submit}>
      <Fieldset disabled>
        <Form.Trigger testID="submit" />
        <Button testID="button">Send</Button>
        <Select id="drawn" onOpenChange={submit}>
          <Select.Trigger testID="select" />
        </Select>
      </Fieldset>
    </Form>
  )
  for (const id of ['submit', 'button', 'select']) {
    const host = root.find(
      (instance) => typeof instance.type === 'string' && instance.props.testID === id
    )
    expect(
      host.props.accessibilityState?.disabled ?? host.props['aria-disabled'],
      id
    ).toBe(true)
  }
  await act(async () => focusFocusable('drawn'))
  expect(submit).not.toHaveBeenCalled()
})

test('disabled caption targets remain registered and inert until unmounted', async () => {
  const warn = vi.spyOn(console, 'warn')
  const edit = vi.fn()
  const ids = [
    'email',
    'send',
    'alerts',
    'subscribed',
    'region',
    'system-region',
    'system-regions',
  ]
  try {
    vi.stubEnv('NODE_ENV', 'development')
    await render(
      <Fieldset disabled>
        <Input id="email" />
        <Checkbox id="send" onCheckedChange={edit} />
        <Switch id="alerts" onCheckedChange={edit} />
        <RadioGroup onValueChange={edit}>
          <RadioGroup.Item value="yes" id="subscribed" />
        </RadioGroup>
        <Select id="region" onOpenChange={edit}>
          <Select.Trigger />
        </Select>
        <Select native id="system-region" onOpenChange={edit}>
          <Select.Item value="a">North</Select.Item>
        </Select>
        <Select native multiple id="system-regions" onValueChange={edit}>
          <Select.Item value="a">North</Select.Item>
        </Select>
      </Fieldset>
    )
    await act(async () => {
      for (const id of ids) focusFocusable(id)
    })
    expect(edit).not.toHaveBeenCalled()
    expect(
      warn.mock.calls.filter(([message]) => message === 'No input found for id')
    ).toEqual([])
    await render(null)
    for (const id of ids) {
      focusFocusable(id)
      expect(warn).toHaveBeenCalledWith('No input found for id', id)
    }
  } finally {
    vi.unstubAllEnvs()
    warn.mockRestore()
  }
})

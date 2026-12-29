import { styled, MessageProvider } from 'thestralui/styling'
import { Select as Styled } from 'thestralui/select'
import { Adapt } from '@thestralui/ui/components/overlays/adapt/index'
import { View } from 'thestralui/styling'
import { Label } from '@thestralui/ui/components/typography/label/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { type ReactNode } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'
const focus = vi.hoisted(() => vi.fn())
vi.hoisted(() => {
  vi.stubEnv('TEST_NATIVE_PLATFORM', 'ios')
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  AccessibilityInfo: { sendAccessibilityEvent: focus },
}))
const config = createThestralUI(getDefaultThestralUIConfig('native'))
let tree: ReactTestRenderer | undefined
async function mount(node: ReactNode) {
  const scene = <ThestralUIProvider config={config}>{node}</ThestralUIProvider>
  await act(async () => {
    if (tree) tree.update(scene)
    else
      tree = create(scene, {
        createNodeMock: ({ props }) => ({
          testID: (props as { testID?: string }).testID,
          measure() {},
          measureInWindow() {},
        }),
      })
  })
}
afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  focus.mockClear()
})
function input() {
  return tree!.root.findAll(
    (n) => typeof n.type === 'string' && n.props.configuration?.kind
  )[0]
}
function style(node: ReturnType<typeof input>) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}
test('picker layout follows trigger props even after a shorter measurement', async () => {
  const layout = vi.fn()
  await mount(
    <Select native>
      <Select.Trigger width={210} style={{ flexShrink: 1 }} onLayout={layout} />
      <Select.Item value="a">Alpha</Select.Item>
    </Select>
  )
  await act(async () =>
    input().props.onInputSize({ nativeEvent: { width: 74, height: 45 } })
  )
  expect(style(input())).toMatchObject({ width: 210, flexShrink: 1 })
  expect(input().props.onLayout).toBe(layout)
})
test('a trigger labelled by a separate caption retains the field name', async () => {
  await mount(
    <>
      <Label id="caption">Destination</Label>
      <Select native>
        <Select.Trigger aria-labelledby="caption" />
        <Select.Item value="home">Home</Select.Item>
      </Select>
    </>
  )
  expect(input().props.configuration.label).toBe('Destination')
})
test('multiple selection names each checkbox with its field and localized state', async () => {
  await mount(
    <Select native multiple defaultValue={['a']}>
      <Select.Trigger aria-label="Cities" />
      <Select.Item value="a">Rome</Select.Item>
    </Select>
  )
  expect(input().props.configuration).toMatchObject({
    label: 'Cities, Rome',
    accessibilityValue: 'Checked',
  })
})
test('a field name never displaces a visible placeholder or labeled section', async () => {
  await mount(
    <Select native>
      <Select.Trigger aria-label="Team">
        <Select.Value placeholder="Choose" />
      </Select.Trigger>
      <Select.Group>
        <Select.Label>Recent</Select.Label>
        <Select.Item value="a">Alpha</Select.Item>
      </Select.Group>
    </Select>
  )
  expect(input().props.configuration).toMatchObject({
    label: 'Team',
    placeholder: 'Choose',
    options: [{ groupLabel: 'Recent', group: 1, label: 'Alpha' }],
  })
})
test('a native menu documents unsupported visibility and custom display props on use', async () => {
  const warn = vi.spyOn(console, 'warn')
  try {
    await mount(
      <Select
        native
        open
        onOpenChange={vi.fn()}
        onActiveChange={vi.fn()}
        renderValue={() => null}
      >
        <Select.Item value="a">A</Select.Item>
      </Select>
    )
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Omit native for controlled opening')
    )
  } finally {
    warn.mockRestore()
  }
})
function host(id: string) {
  return tree!.root.find((n) => typeof n.type === 'string' && n.props.testID === id)
}
test('drawn mobile triggers retain the combobox role and button accessibility fallback', async () => {
  await mount(
    <Select>
      <Select.Trigger testID="toggle" />
    </Select>
  )
  expect(host('toggle').props).toMatchObject({
    role: 'combobox',
    accessibilityRole: 'button',
    accessible: true,
  })
})
test('drawn direction reaches the trigger and native viewport', async () => {
  await mount(
    <Select dir="rtl" open>
      <Select.Trigger testID="toggle" />
      <Select.Viewport testID="items">
        <Select.Item value="a">One</Select.Item>
      </Select.Viewport>
    </Select>
  )
  expect(style(host('toggle')).direction).toBe('rtl')
  expect(style(host('items')).direction).toBe('rtl')
})
test('the default drawn trigger shrinks beside its siblings', async () => {
  await mount(
    <Styled>
      <Styled.Trigger testID="choice">
        <Styled.Value placeholder="Choose" />
      </Styled.Trigger>
    </Styled>
  )
  expect(style(host('choice')).flexShrink).toBe(1)
})
test('an adapted native list scrolls independently without floating card constraints', async () => {
  await mount(
    <Styled open>
      <Adapt when>
        <View testID="target">
          <Adapt.Contents />
        </View>
      </Adapt>
      <Styled.Content>
        <Styled.Viewport testID="viewport">
          {Array.from({ length: 10 }, (_, i) => (
            <Styled.Item key={i} value={String(i)}>
              <Styled.ItemText>Item {i}</Styled.ItemText>
            </Styled.Item>
          ))}
        </Styled.Viewport>
      </Styled.Content>
    </Styled>
  )
  expect(style(host('viewport')).maxHeight).toBeUndefined()
  expect(
    host('target').findAll(
      (n) => typeof n.type === 'string' && String(n.type).includes('ScrollView')
    ).length
  ).toBeGreaterThan(0)
})
test('closing the adapted list restores screen-reader focus to its trigger', async () => {
  const panel = (open: boolean) => (
    <Select open={open}>
      <Select.Trigger testID="toggle" />
      <Adapt when>
        <View>
          <Adapt.Contents />
        </View>
      </Adapt>
      <Select.Content>
        <Select.Viewport>
          <Select.Item value="a">One</Select.Item>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
  await mount(panel(true))
  await mount(panel(false))
  expect(focus).toHaveBeenCalledWith(
    expect.objectContaining({ testID: 'toggle' }),
    'focus'
  )
})
test('native options and triggers survive styled names and app components', async () => {
  const Choice = styled(Select.Item, { displayName: 'CityChoice' })
  function More() {
    return <Select.Item value="b">Berlin</Select.Item>
  }
  function Opener() {
    return <Select.Trigger aria-label="City" />
  }
  await mount(
    <Select native>
      <Opener />
      <Select.Group>
        <Choice value="a">Athens</Choice>
        <More />
      </Select.Group>
    </Select>
  )
  expect(input().props.configuration).toMatchObject({
    label: 'City',
    options: [{ label: 'Athens' }, { label: 'Berlin' }],
  })
})
test('custom translated option labels are read from the mounted text', async () => {
  function Translation() {
    return <>Athènes</>
  }
  await mount(
    <Select native>
      <Select.Item value="el">
        <Select.ItemText>
          <Translation />
        </Select.ItemText>
      </Select.Item>
    </Select>
  )
  const probe = tree!.root.find((n) => typeof n.type === 'string' && n.props.onTextLayout)
  await act(async () =>
    probe.props.onTextLayout({ nativeEvent: { lines: [{ text: 'Athènes' }] } })
  )
  expect(input().props.configuration.options[0].label).toBe('Athènes')
})

test('two checkbox edits in one commit accumulate in a multiple select', async () => {
  const change = vi.fn()
  await mount(
    <Select native multiple onValueChange={change}>
      <Select.Item value="a">Alpha</Select.Item>
      <Select.Item value="b">Beta</Select.Item>
    </Select>
  )
  const choices = tree!.root.findAll(
    (n) => typeof n.type === 'string' && n.props.configuration?.kind
  )
  await act(async () => {
    choices[0].props.onInputChange({ nativeEvent: { value: 'true' } })
    choices[1].props.onInputChange({ nativeEvent: { value: 'true' } })
  })
  expect(change.mock.calls.map((call) => call[0])).toEqual([['a'], ['a', 'b']])
})

test('separate text parts in a native choice stay separated while inline text stays joined', async () => {
  await mount(
    <Select native>
      <Select.Item value="a">
        <Select.ItemText>New{<>ark</>}</Select.ItemText>
        <Select.ItemText>Airport</Select.ItemText>
      </Select.Item>
    </Select>
  )
  expect(input().props.configuration.options[0].label).toBe('Newark Airport')
})

test('an empty unnamed picker gets a localized visible and spoken prompt', async () => {
  await mount(
    <MessageProvider messages={{ 'select.placeholder': 'Elegir una opción' }}>
      <Select native>
        <Select.Trigger />
        <Select.Item value="a">Alpha</Select.Item>
      </Select>
    </MessageProvider>
  )
  expect(input().props.configuration).toMatchObject({
    label: 'Elegir una opción',
    placeholder: 'Elegir una opción',
  })
})

test('system options distinguish an absent disabled setting from explicit ARIA booleans', async () => {
  // Attributes supplied by JavaScript callers can also be string-valued.
  const attributes = (disabled: 'true' | 'false'): Record<string, string> => ({
    'aria-disabled': disabled,
  })
  await mount(
    <Select native>
      <Select.Item value="default">Default</Select.Item>
      <Select.Item value="allowed" {...attributes('false')}>
        Allowed
      </Select.Item>
      <Select.Item value="blocked" {...attributes('true')}>
        Blocked
      </Select.Item>
    </Select>
  )
  expect(
    input().props.configuration.options.map(
      (option: { disabled?: boolean }) => option.disabled
    )
  ).toEqual([undefined, false, true])
})

test('the iPhone combobox keeps its button host, name and current choice through state changes', async () => {
  const choose = vi.fn()
  const control = (value: string, open: boolean, disabled = false) => (
    <Select value={value} open={open} onOpenChange={choose}>
      <Select.Trigger testID="choice-rotor" aria-label="City" disabled={disabled}>
        <Select.Value />
      </Select.Trigger>
      <Select.Item value="a">
        <Select.ItemText>Venice</Select.ItemText>
      </Select.Item>
      <Select.Item value="b">
        <Select.ItemText>Berlin</Select.ItemText>
      </Select.Item>
    </Select>
  )
  await mount(control('a', false))
  const button = host('choice-rotor')
  expect(button.type).toBe('SelectTriggerView')
  expect(button.props).toMatchObject({
    role: 'combobox',
    accessibilityRole: 'button',
    accessibilityLabel: 'City',
    accessibilityValue: { text: 'Venice' },
    accessibilityState: { expanded: false, disabled: false },
  })
  await mount(control('b', true, true))
  expect(host('choice-rotor')).toBe(button)
  expect(button.props).toMatchObject({
    accessibilityValue: { text: 'Berlin' },
    accessibilityState: { expanded: true, disabled: true },
  })
})

test('a lazy iPhone combobox speaks the rendered choice while its options are unmounted', async () => {
  const names = { airport_389: 'Lisbon', airport_627: 'Berlin' }
  const control = (value: keyof typeof names) => (
    <Select value={value} lazyMount renderValue={(key) => names[key]}>
      <Select.Trigger testID="destination" aria-label="Destination">
        <Select.Value />
      </Select.Trigger>
      <Select.Content>
        <Select.Viewport>
          <Select.Item value="airport_389">
            <Select.ItemText>Lisbon</Select.ItemText>
          </Select.Item>
          <Select.Item value="airport_627">
            <Select.ItemText>Berlin</Select.ItemText>
          </Select.Item>
        </Select.Viewport>
      </Select.Content>
    </Select>
  )
  for (const value of ['airport_389', 'airport_627'] as const) {
    await mount(control(value))
    expect(host('destination').props.accessibilityValue).toEqual({ text: names[value] })
  }
})

import { act, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { EditMenu, GlassButton, SystemFilterChip } from '@thestralui/glass/action'
import { StyleSheet, Text } from 'react-native'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const action = 'MaterialActionView' as never
const items = [{ id: 'one', title: 'One', onPress: vi.fn() }]

test.each([true, false])(
  'a controlled chip keeps aria-selected=%s until the owner commits a change',
  (selected) => {
    const press = vi.fn()
    const chip = (value: boolean) => (
      <ThestralUIProvider config={config}>
        <SystemFilterChip title="Saved" aria-selected={value} onPress={press} />
      </ThestralUIProvider>
    )
    const app = render(chip(selected))
    const host = app.UNSAFE_root.findByType(action)
    act(() => host.props.onActivate())
    expect(press).toHaveBeenCalledOnce()
    expect(host.props.configuration.selected).toBe(selected)
    app.rerender(chip(!selected))
    expect(host.props.configuration.selected).toBe(!selected)
  }
)

test('an icon-only single choice sends one native image without a second React accessory', () => {
  const app = render(
    <ThestralUIProvider config={config}>
      <GlassButton
        menu={items}
        menuSelection="single"
        leadingSystemImage="star"
        accessibilityLabel="Saved"
      />
    </ThestralUIProvider>
  )
  const host = app.UNSAFE_root.findByType(action)
  expect(host.props.configuration).toMatchObject({
    single: true,
    systemImage: 'star',
    label: 'Saved',
  })
  expect(host.props.configuration.title).toBeUndefined()
  expect(app.UNSAFE_root.findAllByType('MaterialSymbolView' as never)).toHaveLength(0)
})

test('native menu display and dismissal update TalkBack expansion without changing the label, role or hint', () => {
  const open = vi.fn()
  const app = render(
    <ThestralUIProvider config={config}>
      <GlassButton
        title="Places"
        menu={items}
        accessibilityRole="combobox"
        accessibilityLabel="Station"
        accessibilityHint="Choose a station"
        onMenuOpenChange={open}
      />
    </ThestralUIProvider>
  )
  const host = app.UNSAFE_root.findByType(action)
  const semantics = { role: 'combobox', label: 'Station', hint: 'Choose a station' }
  expect(host.props.configuration).toMatchObject({ ...semantics, expanded: false })
  act(() =>
    host.props.onMenuDisplay({ nativeEvent: JSON.parse(host.props.menuItems)[0] })
  )
  expect(host.props.configuration).toMatchObject({ ...semantics, expanded: true })
  act(() => host.props.onMenuDismiss())
  expect(host.props.configuration).toMatchObject({ ...semantics, expanded: false })
  expect(open.mock.calls).toEqual([[true], [false]])
})

test('replacing the passage retires the old Android selection and its Copy fallback', () => {
  const passage = (text: string) => (
    <ThestralUIProvider config={config}>
      <EditMenu testID="passage" selectedText={text} items={[]}>
        <Text>{text}</Text>
      </EditMenu>
    </ThestralUIProvider>
  )
  const app = render(passage('First station'))
  const host = () => app.UNSAFE_root.findByType('MaterialInteractionView' as never)
  const first = host()
  expect(first.props).toMatchObject({
    mode: 'edit',
    selectedText: 'First station',
    menuItems: '[]',
  })
  app.rerender(passage('Second station'))
  expect(host()).not.toBe(first)
  expect(host().props.selectedText).toBe('Second station')
})

test('auto-height Material titles accept wrapped and re-expanded sizes at the same natural width', () => {
  const app = render(
    <ThestralUIProvider config={config}>
      <GlassButton title="Save the next available reservation" height="auto" />
    </ThestralUIProvider>
  )
  const host = app.UNSAFE_root.findByType(action)
  expect(host.props.configuration.buttonVariant).toBeUndefined()
  for (const height of [48, 112, 48]) {
    act(() => host.props.onIntrinsicSize({ nativeEvent: { width: 348, height } }))
    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      width: 348,
      maxWidth: '100%',
      height,
    })
  }
})

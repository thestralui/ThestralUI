import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, Text, View, createThestralUI } from 'thestralui/styling'
import { SelectableText } from 'thestralui/glass/action'
import { ContextMenu, EditMenu } from 'thestralui/glass/same-style'
import { Input } from '@thestralui/ui/components/forms/input/index'
import { PortalProvider } from 'thestralui/unstyled'
import { Platform } from 'react-native'
import TestRenderer, { act } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('keeps iOS selectable text legible across themes and respects explicit ink', async () => {
  for (const theme of ['dark', 'light']) {
    let renderer: TestRenderer.ReactTestRenderer | undefined
    try {
      await act(async () => {
        renderer = TestRenderer.create(
          <ThestralUIProvider config={config} defaultTheme={theme}>
            <Text testID="reference" color="color">
              Station
            </Text>
            <SelectableText testID="default">Platform 3</SelectableText>
            <SelectableText testID="custom" color="#8575fb">
              Platform 4
            </SelectableText>
            <SelectableText testID="styled" style={{ color: '#2c8ce6' }}>
              Platform 5
            </SelectableText>
          </ThestralUIProvider>
        )
      })
      const ink = (id: string) => {
        const host = renderer!.root
          .findAll((node) => typeof node.type === 'string' && node.props.testID === id)
          .at(-1)!
        return Object.assign({}, ...[host.props.style].flat(Infinity)).color
      }
      expect(ink('reference')).toBeDefined()
      expect(ink('default')).toEqual(ink('reference'))
      expect(ink('custom')).toBe('#8575fb')
      expect(ink('styled')).toBe('#2c8ce6')
    } finally {
      await act(async () => renderer?.unmount())
    }
  }
})

test('the amount field preserves native editing and selectable copy uses a read-only multiline text view', async () => {
  const previous = { OS: Platform.OS, Version: Platform.Version }
  Object.assign(Platform, { OS: 'ios', Version: '26.2' })
  let renderer: TestRenderer.ReactTestRenderer | undefined
  try {
    await act(async () => {
      renderer = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <Input testID="amount" value="120" keyboardType="decimal-pad" />
          <SelectableText testID="selection" fontSize={13} lineHeight={1.3}>
            Savings for this venue
          </SelectableText>
        </ThestralUIProvider>
      )
    })
    function input(id: string) {
      return renderer!.root
        .findAll((node) => typeof node.type === 'string' && node.props.testID === id)
        .at(-1)!
    }
    expect(input('amount').props).toMatchObject({
      value: '120',
      editable: true,
      keyboardType: 'decimal-pad',
    })
    expect(input('amount').props.contextMenuHidden).not.toBe(true)
    expect(input('selection').props.style.lineHeight).toBeCloseTo(16.9)
    expect(input('selection').props).toMatchObject({
      value: 'Savings for this venue',
      multiline: true,
      editable: false,
      contextMenuHidden: false,
      scrollEnabled: false,
    })
  } finally {
    Object.assign(Platform, previous)
    await act(async () => renderer?.unmount())
  }
})

test('same-style · a drawn row cancels a pending hold on scroll and handles its current item after reuse', async () => {
  vi.useFakeTimers()
  const action = vi.fn()
  const scene = (id: string) => (
    <ThestralUIProvider config={config}>
      <PortalProvider shouldAddRootHost>
        <ContextMenu
          key={id}
          testID="row"
          items={[{ id, title: id, onPress: () => action(id) }]}
        >
          <View>
            <Text>{id}</Text>
          </View>
        </ContextMenu>
      </PortalProvider>
    </ThestralUIProvider>
  )
  let renderer: TestRenderer.ReactTestRenderer | undefined
  try {
    await act(async () => {
      renderer = TestRenderer.create(scene('first'))
    })
    const row = () =>
      renderer!.root.findAll(
        (node) => typeof node.type === 'string' && node.props.testID === 'row'
      )[0]
    const finger = (x: number) => ({ nativeEvent: { pageX: x, pageY: 20 } })
    await act(async () => {
      row().props.onTouchStart(finger(10))
      row().props.onTouchMove(finger(30))
      vi.advanceTimersByTime(600)
    })
    expect(
      renderer!.root.findAll(
        (node) =>
          node.props.role === 'menuitem' || node.props.accessibilityRole === 'menuitem'
      )
    ).toHaveLength(0)
    await act(async () => {
      row().props.onTouchStart(finger(10))
      renderer!.update(scene('second'))
    })
    await act(async () => {
      vi.advanceTimersByTime(600)
    })
    expect(
      renderer!.root.findAll(
        (node) =>
          node.props.role === 'menuitem' || node.props.accessibilityRole === 'menuitem'
      )
    ).toHaveLength(0)
    await act(async () => {
      row().props.onTouchStart(finger(10))
      vi.advanceTimersByTime(600)
    })
    const item = renderer!.root.findAll(
      (node) => node.props.testID === 'second' && node.props.onPress
    )[0]
    await act(async () => item.props.onPress())
    expect(action.mock.calls).toEqual([['second']])
  } finally {
    await act(async () => renderer?.unmount())
    vi.useRealTimers()
  }
})

test('same-style · custom selected content exposes the original text and its localized copy command on drawn hosts', async () => {
  vi.useFakeTimers()
  let renderer: TestRenderer.ReactTestRenderer | undefined
  try {
    await act(async () => {
      renderer = TestRenderer.create(
        <ThestralUIProvider config={config}>
          <PortalProvider shouldAddRootHost>
            <EditMenu items={[]} testID="offer" selectedText="مرحبا" copyLabel="نسخ">
              <Text>مرحبا</Text>
            </EditMenu>
          </PortalProvider>
        </ThestralUIProvider>
      )
    })
    const host = renderer!.root.findAll(
      (node) => typeof node.type === 'string' && node.props.testID === 'offer'
    )[0]
    await act(async () => {
      host.props.onTouchStart({ nativeEvent: { pageX: 20, pageY: 20 } })
      vi.advanceTimersByTime(500)
    })
    expect(
      renderer!.root.findAll((node) => node.props.accessibilityLabel === 'نسخ').length
    ).toBeGreaterThan(0)
    expect(
      renderer!.root.findAll(
        (node) => node.props.selectable && node.props.children === 'مرحبا'
      ).length
    ).toBeGreaterThan(0)
  } finally {
    await act(async () => renderer?.unmount())
    vi.useRealTimers()
  }
})

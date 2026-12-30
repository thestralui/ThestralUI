import { cleanup, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View, Text } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { afterEach, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
afterEach(cleanup)

function scene(id?: string, slot = false) {
  return (
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="trip" native={false}>
        <Accordion.Item value="trip">
          <Accordion.Header>
            {slot ? (
              <Accordion.Trigger asChild>
                <View testID="toggle" id={id}>
                  <Text>Trip</Text>
                </View>
              </Accordion.Trigger>
            ) : (
              <Accordion.Trigger testID="toggle" id={id}>
                Trip
              </Accordion.Trigger>
            )}
          </Accordion.Header>
          <Accordion.Content testID="details">
            <Text>Departure</Text>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
}

test.each([false, true])(
  'Android disclosure follows the actual trigger ID, slotted=%s',
  (slot) => {
    const page = render(scene('outbound', slot))
    for (const id of ['outbound', 'inbound', undefined]) {
      page.rerender(scene(id, slot))
      const button = page.getByTestId('toggle').props
      const panel = page.getByTestId('details').props
      const target = button.id ?? button.nativeID
      const label = panel['aria-labelledby'] ?? panel.accessibilityLabelledBy
      expect(target).toBeTruthy()
      if (id) expect(target).toBe(id)
      expect(Array.isArray(label) ? label[0] : label).toBe(target)
    }
  }
)

import { vi } from 'vitest'
test('native keyboard navigation follows the trigger collection and skips disabled rows', () => {
  const first = { focus: vi.fn() },
    last = { focus: vi.fn() },
    middle = { focus: vi.fn() }
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" testID="group">
        {['first', 'middle', 'last'].map((value) => (
          <Accordion.Item key={value} value={value} disabled={value === 'middle'}>
            <Accordion.Trigger testID={value}>{value}</Accordion.Trigger>
          </Accordion.Item>
        ))}
      </Accordion>
    </ThestralUIProvider>,
    {
      createNodeMock: ({ props }) => {
        const id = (props as { testID?: string }).testID
        return id === 'first'
          ? first
          : id === 'last'
            ? last
            : id === 'middle'
              ? middle
              : {}
      },
    }
  )
  const keyDown = page.getByTestId('group').props.onKeyDown
  const preventDefault = vi.fn()
  for (const nativeEvent of [
    { key: 'ArrowRight' },
    { key: 'ArrowDown', ctrlKey: true },
  ]) {
    keyDown({ target: first, nativeEvent, preventDefault })
  }
  expect(preventDefault).not.toHaveBeenCalled()
  expect(first.focus).not.toHaveBeenCalled()
  expect(last.focus).not.toHaveBeenCalled()
  keyDown?.({ target: first, nativeEvent: { key: 'ArrowDown' }, preventDefault })
  expect(last.focus).toHaveBeenCalledOnce()
  expect(middle.focus).not.toHaveBeenCalled()
  expect(preventDefault).toHaveBeenCalledOnce()
})

test('repeated disclosure triggers and panels on Android have distinct native IDs', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Trigger testID="a">Open</Accordion.Trigger>
          <Accordion.Trigger testID="b">Toggle</Accordion.Trigger>
          <Accordion.Content testID="c">First</Accordion.Content>
          <Accordion.Content testID="d">Second</Accordion.Content>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const ids = ['a', 'b', 'c', 'd'].map((id) => {
    const props = page.getByTestId(id).props
    return props.id ?? props.nativeID
  })
  expect(new Set(ids).size).toBe(4)
  expect(page.getByTestId('d').props['aria-labelledby']).toBe(ids[0])
})

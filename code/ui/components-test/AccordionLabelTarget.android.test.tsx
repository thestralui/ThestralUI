import { cleanup, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View, Text } from '@thestralui/core'
import { Accordion } from '@thestralui/accordion'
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

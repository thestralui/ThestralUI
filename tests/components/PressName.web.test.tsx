import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  MessageProvider,
  ThestralUIProvider,
  View,
} from 'thestralui/styling'
import { Button, Input, ListItem, SizableText, XStack } from 'thestralui'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test.each(['onPress', 'onClick'] as const)(
  'a view with %s exposes its name and activates once per key',
  (event) => {
    const activate = vi.fn()
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View {...{ [event]: activate }}>
          <span>Plan trip</span>
        </View>
      </ThestralUIProvider>
    )
    const button = page.getByRole('button', { name: 'Plan trip' })
    expect(button).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(button, { key: 'Enter' })
    fireEvent.keyDown(button, { key: ' ' })
    expect(activate).toHaveBeenCalledTimes(2)
  }
)

test('public buttons and pressable list items preserve native names and label references', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <span id="venue">Garden</span>
      <span id="action">details</span>
      <Button testID="button-name" accessibilityLabel="Open garden">
        Open
      </Button>
      <Button testID="button-refs" accessibilityLabelledBy={['venue', 'action']}>
        Open
      </Button>
      <ListItem
        testID="row-name"
        accessibilityLabel="Open garden"
        onPress={vi.fn()}
        title="Open"
      />
      <ListItem
        testID="row-ref"
        accessibilityLabelledBy="venue"
        onPress={vi.fn()}
        title="Open"
      />
      <ListItem
        testID="row-override"
        aria-labelledby="action"
        accessibilityLabelledBy="venue"
        onPress={vi.fn()}
        title="Open"
      />
    </ThestralUIProvider>
  )
  expect(page.getByTestId('button-name')).toHaveAccessibleName('Open garden')
  expect(page.getByTestId('row-name')).toHaveAccessibleName('Open garden')
  expect(page.getByTestId('button-refs')).toHaveAccessibleName('Garden details')
  expect(page.getByTestId('row-ref')).toHaveAccessibleName('Garden')
  expect(page.getByTestId('row-override')).toHaveAccessibleName('details')
})

test.each(['button', 'tab'] as const)(
  'an explicit %s is reachable and activates once from the keyboard',
  (role) => {
    const onPress = vi.fn()
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View role={role} onPress={onPress}>
          Choose
        </View>
      </ThestralUIProvider>
    )
    const control = page.getByRole(role, { name: 'Choose' })
    expect(control).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(control, { key: 'Enter' })
    fireEvent.keyDown(control, { key: ' ' })
    expect(onPress).toHaveBeenCalledTimes(2)
  }
)

test('native names, roles and states reach the web host, with explicit ARIA taking priority', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Input accessibilityLabel="Find a venue" />
      <SizableText accessibilityRole="header" aria-level={2}>
        Nearby
      </SizableText>
      <XStack
        accessibilityRole="tab"
        accessibilityLabel="Dining"
        accessibilityState={{ selected: true, disabled: false }}
      />
      <View
        role="button"
        accessibilityState={{ selected: false }}
        accessibilityLabel="Save"
      />
      <View
        aria-label="Custom"
        accessibilityLabel="Fallback"
        role="button"
        aria-pressed={false}
        accessibilityState={{ selected: true }}
      />
      <View accessibilityLiveRegion="polite" testID="updates" />
    </ThestralUIProvider>
  )
  expect(page.getByRole('textbox', { name: 'Find a venue' })).toBeVisible()
  expect(page.getByRole('heading', { level: 2 })).toHaveTextContent('Nearby')
  const tab = page.getByRole('tab', { name: 'Dining', selected: true })
  expect(tab).toHaveAttribute('aria-disabled', 'false')
  expect(page.getByRole('button', { name: 'Save', pressed: false })).not.toHaveAttribute(
    'aria-selected'
  )
  expect(
    page.getByRole('button', { name: 'Custom', pressed: false })
  ).not.toHaveAttribute('accessibilitylabel')
  expect(page.getByTestId('updates')).toHaveAttribute('aria-live', 'polite')
})

test('native tab bar and toggle roles expose their web equivalents', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View accessibilityRole="tabbar" accessibilityLabel="Sections" />
      <View
        accessibilityRole="togglebutton"
        accessibilityLabel="Save"
        accessibilityState={{ checked: true }}
      />
    </ThestralUIProvider>
  )
  expect(page.getByRole('tablist', { name: 'Sections' })).toBeVisible()
  expect(page.getByRole('button', { name: 'Save', pressed: true })).toBeVisible()
})

test('explicit keyboard handlers own activation on a role pressable', () => {
  const press = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View
        role="tab"
        onKeyDown={(event) => {
          if (event.key === 'Enter') press()
        }}
        onPress={press}
      >
        First
      </View>
      <View
        role="button"
        onKeyUp={(event) => {
          if (event.key === ' ') press()
        }}
        onPress={press}
      >
        Second
      </View>
    </ThestralUIProvider>
  )
  fireEvent.keyDown(page.getByRole('tab'), { key: 'Enter' })
  fireEvent.keyDown(page.getByRole('button'), { key: ' ' })
  fireEvent.keyUp(page.getByRole('button'), { key: ' ' })
  expect(press).toHaveBeenCalledTimes(2)
})

test.each(['asChild', 'render'] as const)(
  'an explicit role preserves keyboard activation owned by the %s host',
  (host) => {
    const activate = vi.fn()
    const element = <span onKeyUp={() => activate()}>Choose date</span>
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        {host === 'asChild' ? (
          <View role="tab" asChild onPress={activate}>
            {element}
          </View>
        ) : (
          <View role="tab" render={element} onPress={activate}>
            Choose date
          </View>
        )}
      </ThestralUIProvider>
    )
    const tab = page.getByRole('tab', { name: 'Choose date' })
    fireEvent.keyDown(tab, { key: ' ' })
    fireEvent.keyUp(tab, { key: ' ' })
    expect(activate).toHaveBeenCalledTimes(1)
  }
)

test('a slotted Button gives its action and icons to the supplied host', () => {
  const activate = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button asChild onPress={activate} icon={<span data-testid="start-icon" />}>
        <a href="#garden" role="link">
          Garden
        </a>
      </Button>
    </ThestralUIProvider>
  )
  const target = page.getByRole('link', { name: 'Garden' })
  expect(page.container.querySelector('button')).toBeNull()
  expect(target).toContainElement(page.getByTestId('start-icon'))
  fireEvent.click(target)
  expect(activate).toHaveBeenCalledTimes(1)
})

test('a slotted press host preserves its name and native link semantics', () => {
  const onPress = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View asChild onPress={onPress}>
        <span>Save place</span>
      </View>
      <View render={<span />} onPress={onPress}>
        View stays
      </View>
      <View asChild onPress={onPress}>
        <a href="#map">Open map</a>
      </View>
    </ThestralUIProvider>
  )
  const button = page.getByRole('button', { name: 'Save place' })
  fireEvent.keyDown(button, { key: 'Enter' })
  expect(onPress).toHaveBeenCalledTimes(1)
  expect(page.getByRole('button', { name: 'View stays' })).toBeVisible()
  expect(page.getByRole('link', { name: 'Open map' })).toBeVisible()
})

test('a custom close caption names its host and a custom glyph uses the localized fallback', () => {
  function Caption() {
    return <span>Finish booking</span>
  }
  function Glyph() {
    return <svg aria-hidden />
  }
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <MessageProvider messages={{ 'dialog.close': 'Close panel' }}>
        <Dialog open>
          <Dialog.Close>
            <Caption />
          </Dialog.Close>
          <Dialog.Close>
            <Glyph />
          </Dialog.Close>
          <Dialog.Close aria-label="Leave booking">
            <Caption />
          </Dialog.Close>
        </Dialog>
      </MessageProvider>
    </ThestralUIProvider>
  )
  for (const name of ['Finish booking', 'Close panel', 'Leave booking']) {
    expect(page.getByRole('button', { name })).toBeVisible()
  }
})

test('native web selects fall back to the selected text and preserve authored names', async () => {
  const options = (
    <>
      <Select.Item value="rail">
        <Select.ItemText>Train</Select.ItemText>
      </Select.Item>
      <Select.Item value="walk">
        <Select.ItemText>On foot</Select.ItemText>
      </Select.Item>
    </>
  )
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Select native="web" defaultValue="rail">
        <Select.Group>{options}</Select.Group>
      </Select>
      <Select native="web" multiple defaultValue={['rail', 'walk']}>
        <Select.Group>{options}</Select.Group>
      </Select>
      <label htmlFor="journey">Journey</label>
      <Select native="web" id="journey" defaultValue="rail">
        <Select.Group>{options}</Select.Group>
      </Select>
      <Select native="web" defaultValue="rail">
        <Select.Group aria-label="Transport">{options}</Select.Group>
      </Select>
      <Select native="web" defaultValue="rail">
        <Select.Trigger aria-label="Return trip" />
        <Select.Group>{options}</Select.Group>
      </Select>
    </ThestralUIProvider>
  )
  expect(page.getByRole('listbox')).toHaveAccessibleName('Train On foot')
  for (const name of ['Journey', 'Transport', 'Return trip']) {
    expect(page.getByRole('combobox', { name })).toBeVisible()
  }
  const field = page.getByRole('combobox', { name: 'Train' })
  fireEvent.change(field, { target: { value: 'walk' } })
  expect(await page.findByRole('combobox', { name: 'On foot' })).toBe(field)
})

test('a select trigger uses its contents, explicit label, or associated HTML label', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Select>
        <Select.Trigger>
          <Select.Value placeholder="Pick an outing" />
        </Select.Trigger>
      </Select>
      <Select>
        <Select.Trigger aria-label="Distance">
          <Select.Value placeholder="Pick a distance" />
        </Select.Trigger>
      </Select>
      <Select>
        <Select.Trigger asChild>
          <button type="button" data-testid="route-trigger">
            Choose route
          </button>
        </Select.Trigger>
      </Select>
      <label htmlFor="travel">Travel mode</label>
      <Select id="travel">
        <Select.Trigger>
          <Select.Value placeholder="Pick a mode" />
        </Select.Trigger>
      </Select>
    </ThestralUIProvider>
  )
  expect(page.getByRole('combobox', { name: 'Choose route' })).toBe(
    page.getByTestId('route-trigger')
  )
  for (const name of ['Pick an outing', 'Distance', 'Travel mode']) {
    expect(page.getByRole('combobox', { name })).toBeVisible()
  }
})

test('a pressable view exposes its computed name and keyboard activation', () => {
  const onPress = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View onPress={onPress}>
        <span>Plan trip</span>
      </View>
    </ThestralUIProvider>
  )
  const button = page.getByRole('button', { name: 'Plan trip' })
  fireEvent.keyDown(button, { key: 'Enter' })
  expect(onPress).toHaveBeenCalledTimes(1)
})

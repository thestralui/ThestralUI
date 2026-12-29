import { render, fireEvent } from '@testing-library/react-native'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, Text } from 'thestralui/styling'
import { ListItem, ToggleGroup } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

test('multiple selection treats a scalar as one value, including when deselecting it', () => {
  const change = vi.fn()
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ToggleGroup type="multiple" defaultValue="ab" onValueChange={change}>
        <ToggleGroup.Item value="ab" testID="toggle">
          <Text>Both</Text>
        </ToggleGroup.Item>
      </ToggleGroup>
    </ThestralUIProvider>
  )
  fireEvent.press(page.getByTestId('toggle'))
  expect(change).toHaveBeenCalledWith([])
})

test('ListItem.Icon themes siblings individually', () => {
  const Icon = ({ size }: { size?: number }) => <Text>{String(size)}</Text>
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ListItem.Icon size={16}>
        <Icon />
        <Icon />
      </ListItem.Icon>
    </ThestralUIProvider>
  )
  expect(page.getAllByText('16')).toHaveLength(2)
})

test('row icon slots accept fragmented text without leaking literals into View', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ListItem.Icon>
        <>{0} stars</>
      </ListItem.Icon>
    </ThestralUIProvider>
  )
  expect(page.getByText('0 stars')).toBeTruthy()
})

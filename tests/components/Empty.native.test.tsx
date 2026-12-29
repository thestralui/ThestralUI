import { defaultConfig } from 'thestralui/presets/v6'
import { Text, ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Empty } from '@thestralui/private-ui/empty'
import { cleanup, fireEvent, render } from '@testing-library/react-native'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'

// The native test renderer needs the platform's style flattener for role queries.
const styleSheet = require('@thestralui/test-native').StyleSheet
beforeAll(() => {
  const original = Object.getOwnPropertyDescriptor(styleSheet, 'flatten')
  styleSheet.flatten = require('react-native-web/dist/cjs/exports/StyleSheet').flatten
  return () => {
    if (original) Object.defineProperty(styleSheet, 'flatten', original)
    else delete styleSheet.flatten
  }
})

const themes = {
  light: { background: '#eeeeee', color: '#222222' },
  dark: { background: '#111111', color: '#ffffff' },
  light_blue: { background: '#ccddff', color: '#223355' },
  dark_blue: { background: '#002244', color: '#ddeeff' },
}
const config = createThestralUI({ ...defaultConfig, themes })

afterEach(cleanup)

test('native readers reach the heading and action while the illustration stays decorative', () => {
  const onPress = vi.fn()
  const { getByTestId, getByRole, getByText, queryByText } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Empty testID="empty">
        <Empty.Icon testID="icon">
          <Text>Envelope</Text>
        </Empty.Icon>
        <Empty.Title>No messages</Empty.Title>
        <Empty.Description>New messages will appear here.</Empty.Description>
        <Empty.Actions testID="actions">
          <Text accessibilityRole="button" onPress={onPress}>
            Compose
          </Text>
        </Empty.Actions>
      </Empty>
    </ThestralUIProvider>
  )

  expect(getByTestId('empty').props.accessible).toBe(false)
  const icon = getByTestId('icon', { includeHiddenElements: true })
  expect(icon.props).toMatchObject({
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  })
  expect(queryByText('Envelope')).toBeNull()
  const heading = getByRole('header', { name: 'No messages' })
  const description = getByText('New messages will appear here.')
  for (const node of [heading, description]) {
    expect(node.props.allowFontScaling).toBe(true)
    expect(node.props.numberOfLines).toBeUndefined()
  }
  expect(styleSheet.flatten(getByTestId('actions').props.style)).toMatchObject({
    flexWrap: 'wrap',
    justifyContent: 'center',
  })
  fireEvent.press(getByRole('button', { name: 'Compose' }))
  expect(onPress).toHaveBeenCalledOnce()
})

test('native slots inherit size and respond to light, dark and nested themes', () => {
  function example(theme: 'light' | 'dark', size: 'sm' | 'xl', nested = false) {
    return (
      <ThestralUIProvider config={config} defaultTheme={theme}>
        <Empty size={size} theme={nested ? 'blue' : undefined} testID="empty">
          <Empty.Title testID="title">No messages</Empty.Title>
          <Empty.Description testID="description">
            Open your inbox later.
          </Empty.Description>
        </Empty>
      </ThestralUIProvider>
    )
  }

  const view = render(example('light', 'sm'))
  const style = (id: string) => styleSheet.flatten(view.getByTestId(id).props.style)
  // iOS can hand the native view a color for each appearance in one dynamic value.
  function color(
    value: string | { dynamic: { light: string; dark: string } },
    scheme: 'light' | 'dark'
  ) {
    return typeof value === 'string' ? value : value.dynamic[scheme]
  }
  const titleSize = style('title').fontSize
  const descriptionSize = style('description').fontSize
  expect(titleSize).toBeGreaterThan(descriptionSize)
  expect(style('title').lineHeight).toBe(titleSize + 6)
  expect(color(style('empty').backgroundColor, 'light')).toBe(themes.light.background)
  expect(color(style('title').color, 'light')).toBe(themes.light.color)
  view.rerender(example('dark', 'xl'))
  expect(color(style('empty').backgroundColor, 'dark')).toBe(themes.dark.background)
  expect(color(style('description').color, 'dark')).toBe(themes.dark.color)
  expect(style('title').fontSize).toBeGreaterThan(titleSize)
  expect(style('title').lineHeight).toBe(style('title').fontSize + 6)
  expect(style('description').fontSize).toBeGreaterThan(descriptionSize)
  view.rerender(example('dark', 'xl', true))
  expect(color(style('empty').backgroundColor, 'dark')).toBe(themes.dark_blue.background)
  expect(color(style('title').color, 'dark')).toBe(themes.dark_blue.color)
})

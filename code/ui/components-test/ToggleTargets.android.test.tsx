import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, ToggleGroup } from 'thestralui'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('adjacent compact toggles reserve their own Android touch targets', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <ToggleGroup type="single" orientation="vertical">
        <ToggleGroup.Item value="a" size="xs" testID="first" />
        <ToggleGroup.Item value="b" size="xs" testID="second" />
      </ToggleGroup>
    </ThestralUIProvider>
  )
  for (const id of ['first', 'second']) {
    const { style, hitSlop } = page.getByTestId(id).props
    expect(StyleSheet.flatten(style).minHeight).toBeGreaterThanOrEqual(48)
    expect(hitSlop?.top ?? 0).toBe(0)
    expect(hitSlop?.bottom ?? 0).toBe(0)
  }
})

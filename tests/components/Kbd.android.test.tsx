import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Kbd } from '@thestralui/private-ui/kbd'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'android'
})

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('Android uses Control for the primary modifier on the native text host', () => {
  const { getByTestId } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Kbd testID="shortcut" keys={['Mod', 'Shift', 'K']} />
    </ThestralUIProvider>
  )
  const node = getByTestId('shortcut', { includeHiddenElements: true })
  expect(node.type).toBe('Text')
  expect(node.children).toEqual(['Ctrl+Shift+K'])
  expect(node.props.accessible).toBe(true)
  expect(node.props.accessibilityLabel).toBe('Control + Shift + K')
})

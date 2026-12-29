import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { XGroup } from '@thestralui/ui/components/layout/group/index'
import { StyleSheet } from 'react-native'
import { expect, test, vi } from 'vitest'

const manager = vi.hoisted(() => ({ isRTL: true, doLeftAndRightSwapInRTL: false }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager: manager,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([true, false])(
  'an RTL root mirrors group edges exactly once when the renderer swaps sides = %s',
  (swaps) => {
    manager.doLeftAndRightSwapInRTL = swaps
    const page = render(
      <ThestralUIProvider config={config}>
        <XGroup>
          <XGroup.Item>
            <View />
          </XGroup.Item>
          <XGroup.Item>
            <View testID="last" borderRadius={8} borderWidth={1} />
          </XGroup.Item>
        </XGroup>
      </ThestralUIProvider>
    )
    const style = StyleSheet.flatten(page.getByTestId('last').props.style)
    expect(style.borderTopLeftRadius).toBe(swaps ? 0 : 8)
    expect(style.borderTopRightRadius).toBe(swaps ? 8 : 0)
    expect(style.borderLeftWidth).toBe(swaps ? 0 : 1)
    expect(style.borderRightWidth).toBe(swaps ? 1 : 0)
  }
)

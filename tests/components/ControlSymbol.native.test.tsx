import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { Dimensions } from 'react-native'
import { afterEach, expect, test, vi } from 'vitest'
import {
  ControlSymbol,
  SystemSymbol,
} from '@thestralui/ui/components/media/icon/control-symbol.native'

const config = createThestralUI(defaultConfig)

afterEach(() => {
  vi.restoreAllMocks()
})

test.each([
  ['left', 'chevron.left'],
  ['right', 'chevron.right'],
  ['up', 'chevron.up'],
  ['down', 'chevron.down'],
  ['check', 'checkmark'],
  ['more', 'ellipsis'],
  ['close', 'xmark'],
  ['plus', 'plus'],
  ['minus', 'minus'],
] as const)(
  '%s decoration delegates the requested size and theme ink to %s',
  (name, expected) => {
    const page = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <ControlSymbol name={name} size={15} color="color" />
      </ThestralUIProvider>
    )
    expect(page.UNSAFE_getByType(SystemSymbol).props).toMatchObject({
      name: expected,
      size: 15,
      testID: 'symbol-' + name,
      color: expect.any(String),
    })
    expect(page.UNSAFE_getByType(SystemSymbol).props.color).not.toBe('color')
  }
)

test.each([1.5, 2, 3.571])(
  'scales automatic symbols at font scale %s while keeping fixed frames',
  (fontScale) => {
    const screen = { ...Dimensions.get('window'), fontScale }
    vi.spyOn(Dimensions, 'get').mockReturnValue(screen)
    const page = render(
      <ThestralUIProvider config={config}>
        <ControlSymbol name="down" />
        <ControlSymbol name="more" baseSize={20} />
        <ControlSymbol name="check" size={14} />
      </ThestralUIProvider>
    )
    const factor = Math.min(2, fontScale)
    expect(
      page.UNSAFE_getAllByType(SystemSymbol).map((symbol) => symbol.props.size)
    ).toEqual([16 * factor, 20 * factor, 14])
  }
)

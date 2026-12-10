import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
import {
  ControlSymbol,
  SystemSymbol,
} from '../../core/helpers-thestralui/src/ControlSymbol.native'

const config = createThestralUI(defaultConfig)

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

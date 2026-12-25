import { expect, test } from 'vitest'
import { parseBorderShorthand } from '../web/src/helpers/parseBorderShorthand.native'

test.each(['double', 'groove', 'ridge', 'inset', 'outset'])(
  'native %s borders fall back to a supported solid stroke',
  (style) => {
    const parsed = Object.fromEntries(parseBorderShorthand('2px ' + style + ' red')!)
    expect(parsed).toMatchObject({
      borderStyle: 'solid',
      borderTopWidth: 2,
      borderTopColor: 'red',
    })
  }
)
test.each(['none', 'hidden', ''])(
  'native CSS border with style "%s" has no visible stroke',
  (style) => {
    const parsed = Object.fromEntries(parseBorderShorthand('2px ' + style + ' red')!)
    expect(parsed).toMatchObject({
      borderStyle: 'solid',
      borderTopWidth: 0,
      borderRightWidth: 0,
      borderLeftWidth: 0,
      borderBottomWidth: 0,
    })
  }
)

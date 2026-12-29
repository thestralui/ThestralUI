import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { describe, expect, test } from 'vitest'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createMockAnimationDriver } from './mockAnimationDriver'

// Vitest resolves config-default's CJS entry with a CSS driver. Feed the
// native view a value-based driver just as a native bundle would.
const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  animations: createMockAnimationDriver(),
})

describe('animation props', () => {
  test(`renders with no props`, () => {
    const tree = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View />
      </ThestralUIProvider>
    )

    expect(tree.toJSON()).toEqual({
      type: 'View',
      props: { ref: expect.any(Function) },
      children: null,
    })
  })

  test(`renders with animation props`, () => {
    const tree = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <View transition="quick" x={0} />
      </ThestralUIProvider>
    )

    expect(tree.toJSON()).toEqual({
      type: 'View',
      props: { ref: expect.any(Function), style: { transform: [{ translateX: 0 }] } },
      children: null,
    })
  })
})

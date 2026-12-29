process.env.THESTRALUI_TARGET = 'native'

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  ThestralUIProvider,
  Text,
  View,
  createThestralUI,
  hooks,
  setupHooks,
} from '@thestralui/core'
import { render } from '@testing-library/react-native'
import React, { forwardRef } from 'react'
import { View as NativeView } from 'react-native'
import { afterAll, beforeAll, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const originalUseChildren = hooks.useChildren

const CustomHost = forwardRef<any, React.ComponentProps<typeof NativeView>>(
  (props, ref) => (
    <NativeView {...props} ref={ref} accessibilityLabel="custom-render-host" />
  )
)

beforeAll(() => {
  setupHooks({
    useChildren(elementType, children, viewProps) {
      return React.createElement(elementType, viewProps, children)
    },
  })
})

afterAll(() => {
  setupHooks({ useChildren: originalUseChildren })
})

test('native view optimization uses the custom render host', () => {
  const screen = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <View render={<CustomHost />}>
        <Text>Custom host child</Text>
      </View>
    </ThestralUIProvider>
  )

  expect(screen.toJSON()).toMatchObject({
    props: {
      accessibilityLabel: 'custom-render-host',
    },
  })
})

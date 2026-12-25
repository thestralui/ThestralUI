import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  ThestralUIProvider,
  View,
  type ThestralUIElement,
} from '@thestralui/core'
import { View as Host } from 'react-native'
import { createRef } from 'react'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('replacing a rendered host and object ref together detaches the original owner', () => {
  const first = createRef<ThestralUIElement>(),
    second = createRef<ThestralUIElement>()
  function Alternate(props: React.ComponentProps<typeof Host>) {
    return <Host {...props} />
  }
  const scene = (swap: boolean) => (
    <ThestralUIProvider config={config}>
      <View ref={swap ? second : first} render={swap ? <Alternate /> : <Host />} />
    </ThestralUIProvider>
  )
  const screen = render(scene(false), { createNodeMock: () => ({}) })
  expect(first.current).not.toBeNull()
  screen.rerender(scene(true))
  expect(second.current).not.toBeNull()
  expect(first.current).toBeNull()
})

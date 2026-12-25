import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider, View } from '@thestralui/core'
import { useState } from 'react'
import { Text } from 'react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('introducing then removing a group preserves the mounted editor', () => {
  let mounts = 0
  function Editor() {
    const [instance] = useState(() => ++mounts)
    return <Text>{instance}</Text>
  }
  const screen = (active: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View group={active || undefined}>
        <Editor />
      </View>
    </ThestralUIProvider>
  )
  const tree = render(screen(false))
  tree.rerender(screen(true))
  tree.rerender(screen(false))
  expect(mounts).toBe(1)
})

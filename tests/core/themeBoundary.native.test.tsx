import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ThemeUpdate } from '../../packages/thestralui/src/setup/styling/theme-update'
import { useState } from 'react'
import { Text } from 'react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('a first or last inline override preserves the same mounted editor', () => {
  let mounts = 0
  function Editor() {
    const [instance] = useState(() => ++mounts)
    return <Text>{instance}</Text>
  }
  const screen = (active: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <ThemeUpdate {...(active ? { color: '#f00' } : {})}>
        <Editor />
      </ThemeUpdate>
    </ThestralUIProvider>
  )
  const tree = render(screen(false))
  tree.rerender(screen(true))
  tree.rerender(screen(false))
  expect(mounts).toBe(1)
})

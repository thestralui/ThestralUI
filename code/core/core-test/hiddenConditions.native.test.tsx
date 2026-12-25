import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import {
  createThestralUI,
  ThestralUIProvider,
  getMedia,
  setMediaState,
} from '@thestralui/core'
import { VisuallyHidden } from '@thestralui/visually-hidden'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('conditional visibility stays hidden below the selected breakpoint', () => {
  const previous = getMedia()
  try {
    setMediaState({ ...previous, sm: false })
    const tree = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <VisuallyHidden testID="hidden" visible={{ default: false, sm: true }}>
          Payment pending
        </VisuallyHidden>
      </ThestralUIProvider>
    )
    const host = tree.getByTestId('hidden')
    expect(StyleSheet.flatten(host.props.style)).toMatchObject({
      position: 'absolute',
      overflow: 'hidden',
    })
    expect(host.props.accessible).toBe(true)
  } finally {
    setMediaState(previous)
  }
})

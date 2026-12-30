import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  ThestralUIProvider,
  getMedia,
  isAndroid,
  setMediaState,
} from 'thestralui/styling'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { StyleSheet } from 'react-native'
import { expect, test } from 'vitest'
import { passiveAndroidCaption } from './passiveAndroidCaption'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('conditional visibility stays hidden below the selected breakpoint', () => {
  const previous = getMedia()
  try {
    setMediaState({ ...previous, sm: false })
    for (const onPress of [undefined, () => {}]) {
      const tree = render(
        <ThestralUIProvider config={config} defaultTheme="light">
          <VisuallyHidden
            onPress={onPress}
            testID="hidden"
            visible={{ default: false, sm: true }}
          >
            Payment pending
          </VisuallyHidden>
        </ThestralUIProvider>
      )
      const host = tree.getByTestId('hidden')
      expect(StyleSheet.flatten(host.props.style)).toMatchObject({
        position: 'absolute',
        overflow: 'hidden',
      })
      if (isAndroid && !onPress) {
        expect(host.props).toMatchObject(passiveAndroidCaption)
        continue
      }
      expect(host.props.accessible).toBe(true)
    }
  } finally {
    setMediaState(previous)
  }
})

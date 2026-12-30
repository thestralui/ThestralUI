import { Animate } from 'thestralui/unstyled'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import type { ViewProps as RNViewProps } from '@thestralui/ui/styling/types/native/index'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
const nativeFocus: Pick<RNViewProps, 'focusable'> = { focusable: true }
const config = createThestralUI(getDefaultThestralUIConfig('native'))
test('kept native children stay mounted and reject input outside their presence cycle', () => {
  const scene = (present: boolean) => (
    <ThestralUIProvider config={config}>
      <Animate type="presence" keepChildrenMounted present={present}>
        <View accessible {...nativeFocus} testID="region">
          <View />
        </View>
      </Animate>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  page.rerender(scene(false))
  const region = page.getByTestId('region', { includeHiddenElements: true })
  expect(region.props).toMatchObject({
    style: expect.objectContaining({ pointerEvents: 'none' }),
    focusable: false,
    accessible: false,
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants',
  })
  page.rerender(scene(true))
  expect(page.getByTestId('region').props.accessible).toBe(true)
})

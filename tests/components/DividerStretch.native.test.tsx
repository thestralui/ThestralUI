import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { Separator } from '@thestralui/ui/components/layout/separator/index'
import { View } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('a separator stretches across a centered column and a vertical one across a centered row', () => {
  const page = mount(
    <>
      <View alignItems="center">
        <Separator testID="x" />
      </View>
      <View flexDirection="row" alignItems="center">
        <Separator vertical testID="y" />
      </View>
    </>
  )
  for (const id of ['x', 'y'])
    expect(page.getByTestId(id).props.style.alignSelf).toBe('stretch')
})

import { vi, expect, test } from 'vitest'
import { render } from '@testing-library/react-native'
import { Theme, View, createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { simplifiedGetSplitStyles } from './utils'
vi.mock('@thestralui/ui/runtime/environment', async () => ({
  ...(await vi.importActual<typeof import('@thestralui/ui/runtime/environment')>(
    '@thestralui/ui/runtime/environment'
  )),
  isIos: true,
  isWeb: false,
  isClient: true,
  isAndroid: false,
  supportsDynamicColorIOS: true,
}))
vi.mock(
  '../../packages/thestralui/src/setup/styling/hooks/doesRootSchemeMatchSystem',
  () => ({
    doesRootSchemeMatchSystem: (scheme: string) => scheme === 'light',
  })
)
const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  settings: { fastSchemeChange: true },
})
test('a forced dark subtree under a light device keeps dark clause colors', () => {
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Theme name="dark">
        <View testID="panel" backgroundColor="light:white dark:black" />
      </Theme>
    </ThestralUIProvider>
  )
  const style = Object.assign(
    {},
    ...[page.getByTestId('panel').props.style].flat(Infinity)
  )
  expect(style.backgroundColor).toBe('#000')
})
test.each(['press', 'disabled'])(
  'inactive %s colors stay out of the iOS dynamic pair',
  (state) => {
    const backgroundColor =
      'light:white dark:black dark:' + state + ':red light:' + state + ':blue'
    const split = simplifiedGetSplitStyles(
      View,
      { backgroundColor },
      { theme: config.themes.light, themeName: 'light' }
    )
    expect(split.style?.backgroundColor).toEqual({
      dynamic: { light: '#fff', dark: '#000' },
    })
  }
)

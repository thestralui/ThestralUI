import { vi, expect, test } from 'vitest'
import { render } from '@testing-library/react-native'
import { Theme, View, createThestralUI, ThestralUIProvider } from '../web/src'
import { getDefaultThestralUIConfig } from '../config-default'
import { simplifiedGetSplitStyles } from './utils'
vi.mock('@thestralui/constants', async () => ({
  ...(await vi.importActual<typeof import('@thestralui/constants')>(
    '@thestralui/constants'
  )),
  isIos: true,
  isWeb: false,
  isClient: true,
  isAndroid: false,
  supportsDynamicColorIOS: true,
}))
vi.mock('../web/src/hooks/doesRootSchemeMatchSystem', () => ({
  doesRootSchemeMatchSystem: (scheme: string) => scheme === 'light',
}))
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

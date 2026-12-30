import { act, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createThestralUI,
  Theme,
  ThestralUIProvider,
  useTheme,
  useThemeName,
} from 'thestralui/styling'
import { ThemeUpdate } from '../../packages/thestralui/src/setup/styling/theme-update'
import { Text } from 'react-native'
import { expect, test } from 'vitest'
const base = getDefaultThestralUIConfig('native')
const config = createThestralUI({
  ...base,
  settings: { ...base.settings, optimizeFor: 'updates' },
  variables: { surfaceBorder: 'color' },
  themes: { ...base.themes, light_sky: { background: '#ace' } },
})
function Read() {
  const theme = useTheme() as Record<string, { val: string }>
  return (
    <Text>
      {[
        useThemeName(),
        theme.surfaceBorder.val,
        theme.color.val,
        theme.background.val,
      ].join('/')}
    </Text>
  )
}
const read = <Read />
test('a transparent theme publishes same-name updates to a reused reader', async () => {
  const screen = (color: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <ThemeUpdate {...{ color }}>
        <Theme>{read}</Theme>
      </ThemeUpdate>
    </ThestralUIProvider>
  )
  const tree = render(screen('#c00'))
  expect(tree.getByText(/\/#c00\//)).toBeTruthy()
  await act(async () => tree.rerender(screen('#00c')))
  expect(tree.getByText(/\/#00c\//)).toBeTruthy()
})
test('a sparse named palette inherits inline variables and owns declared keys', async () => {
  const screen = (surfaceBorder: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <ThemeUpdate {...{ surfaceBorder, background: '#abc' }}>
        <Theme name="sky">{read}</Theme>
      </ThemeUpdate>
    </ThestralUIProvider>
  )
  const tree = render(screen('#c00'))
  expect(tree.getByText(/^light_sky\/#c00\/.*\/#ace$/)).toBeTruthy()
  await act(async () => tree.rerender(screen('#00c')))
  expect(tree.getByText(/^light_sky\/#00c\/.*\/#ace$/)).toBeTruthy()
})
test('a passThrough change alone drops and restores the authored theme', async () => {
  const screen = (passThrough: boolean) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Theme name="dark" passThrough={passThrough}>
        {read}
      </Theme>
    </ThestralUIProvider>
  )
  const tree = render(screen(false))
  expect(tree.getByText(/^dark\//)).toBeTruthy()
  await act(async () => tree.rerender(screen(true)))
  expect(tree.getByText(/^light\//)).toBeTruthy()
  await act(async () => tree.rerender(screen(false)))
  expect(tree.getByText(/^dark\//)).toBeTruthy()
})

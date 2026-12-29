import { act, render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { createThestralUI, ThestralUIProvider, useTheme, Theme } from 'thestralui/styling'
import { ThemeUpdate } from '../../packages/thestralui/src/setup/styling/theme-update'
vi.mock('@thestralui/ui/runtime/environment', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@thestralui/ui/runtime/environment')>()),
  supportsDynamicColorIOS: true,
}))
vi.mock(
  '../../packages/thestralui/src/setup/styling/hooks/doesRootSchemeMatchSystem',
  () => ({
    doesRootSchemeMatchSystem: () => true,
  })
)
const config = createThestralUI({
  settings: { optimizeFor: 'updates', fastSchemeChange: true },
  themes: {
    light: { color: '#111', background: '#222', width: 8 },
    dark: { color: '#fff', width: 10 },
  },
})
test('a deoptimized palette boundary reaches descendants and can be toggled', async () => {
  const color = vi.fn()
  function Read() {
    color(useTheme().color?.get())
    return null
  }
  const screen = (deopt: boolean) => (
    <ThestralUIProvider config={config}>
      <Theme deopt={deopt}>
        <Read />
      </Theme>
    </ThestralUIProvider>
  )
  const tree = render(screen(true))
  expect(color).toHaveBeenLastCalledWith('#111')
  await act(async () => tree.rerender(screen(false)))
  expect(color).toHaveBeenLastCalledWith({ dynamic: { light: '#111', dark: '#fff' } })
})
test('an asymmetric palette returns its plain color without a missing dynamic channel', () => {
  const background = vi.fn()
  function Read() {
    background(useTheme().background?.get())
    return null
  }
  render(
    <ThestralUIProvider config={config}>
      <Read />
    </ThestralUIProvider>
  )
  expect(background).toHaveBeenCalledWith('#222')
})
test('numeric theme getters return numbers with and without the fast iOS path', () => {
  const calls = vi.fn()
  function Read() {
    const width = useTheme().width
    calls(width?.get(), width?.get('web'))
    return null
  }
  render(
    <ThestralUIProvider config={config}>
      <Read />
    </ThestralUIProvider>
  )
  expect(calls).toHaveBeenCalledWith(8, 8)
})
test('inline value edits rerender only readers of changed variables in updates mode', async () => {
  const read = vi.fn()
  function Read() {
    read(useTheme().color?.val)
    return null
  }
  const child = <Read />
  const screen = (background: string, color: string) => (
    <ThestralUIProvider config={config}>
      <ThemeUpdate {...{ background, color }}>{child}</ThemeUpdate>
    </ThestralUIProvider>
  )
  const tree = render(screen('#123', '#444'))
  await act(async () => tree.rerender(screen('#234', '#444')))
  expect(read).toHaveBeenCalledOnce()
  await act(async () => tree.rerender(screen('#234', '#555')))
  expect(read.mock.calls).toEqual([['#444'], ['#555']])
})

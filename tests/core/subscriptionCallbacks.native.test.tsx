import { act, render } from '@testing-library/react-native'
import { test, expect, vi } from 'vitest'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { useThemeWithState } from '@thestralui/ui/styling/theme/useTheme'
const config = createThestralUI({
  settings: { optimizeFor: 'updates' },
  themes: {
    light: { color: 'red' },
    dark: { color: 'blue' },
    light_card: { color: 'orange' },
    dark_card: { color: 'cyan' },
  },
})
test('nativeUpdate can commit a change to a named scope without a React render', async () => {
  const nativeUpdate = vi.fn(() => true)
  const rendered = vi.fn()
  function Read() {
    const [theme] = useThemeWithState({ name: 'card', nativeUpdate })
    rendered(theme.color.val)
    return null
  }
  const child = <Read />
  const screen = (name: string) => (
    <ThestralUIProvider config={config} defaultTheme={name}>
      {child}
    </ThestralUIProvider>
  )
  const tree = render(screen('light'))
  await act(async () => tree.rerender(screen('dark')))
  expect(nativeUpdate).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'dark_card' })
  )
  expect(rendered).toHaveBeenCalledOnce()
})
test('an explicit needsUpdate decision is consulted even for a tracked key', async () => {
  const needsUpdate = vi.fn(() => false)
  const rendered = vi.fn()
  function Read() {
    const [theme] = useThemeWithState({ needsUpdate })
    rendered(theme.color.val)
    return null
  }
  const child = <Read />
  const screen = (name: string) => (
    <ThestralUIProvider config={config} defaultTheme={name}>
      {child}
    </ThestralUIProvider>
  )
  const tree = render(screen('light'))
  needsUpdate.mockClear()
  await act(async () => tree.rerender(screen('dark')))
  expect(needsUpdate).toHaveBeenCalled()
  expect(rendered).toHaveBeenCalledOnce()
})

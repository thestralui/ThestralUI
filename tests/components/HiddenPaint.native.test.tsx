import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/visually-hidden'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('hidden paint cannot be exposed by an inherited minimum or background', () => {
  const page = mount(
    <VisuallyHidden testID="hidden" minWidth={35} minHeight={10} backgroundColor="red">
      Action
    </VisuallyHidden>
  )
  const style = page.getByTestId('hidden').props.style
  expect(style.minWidth ?? 0).toBeLessThanOrEqual(1)
  expect(style.minHeight ?? 0).toBeLessThanOrEqual(1)
  expect(style.backgroundColor).toBe('transparent')
})

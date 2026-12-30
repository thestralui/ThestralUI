import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect } from 'vitest'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { getMedia, setMediaState } from 'thestralui/styling'
import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test('reserving a caption does not pull adjacent controls closer together', () => {
  const page = mount(
    <VisuallyHidden preserveDimensions testID="caption">
      Some text
    </VisuallyHidden>
  )
  const style = page.getByTestId('caption').props.style
  for (const side of ['Left', 'Right', 'Bottom', 'Top'])
    expect(style['margin' + side] ?? style.margin ?? 0).toBe(0)
})
test('a false width clause restores clipped dimensions after a true default', () => {
  const initial = getMedia()
  try {
    setMediaState({ ...initial, sm: true })
    const page = mount(
      <VisuallyHidden preserveDimensions={{ default: true, sm: false }} testID="caption">
        Some text
      </VisuallyHidden>
    )
    expect(page.getByTestId('caption').props.style).toMatchObject({
      position: 'absolute',
      width: 1,
      height: 1,
    })
  } finally {
    setMediaState(initial)
  }
})

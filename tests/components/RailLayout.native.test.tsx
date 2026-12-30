import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'

import { render, act } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

test.each(['horizontal', 'vertical'] as const)(
  'a %s rail and thumb both report their layouts',
  (orientation) => {
    const root = vi.fn(),
      thumb = vi.fn()
    const page = mount(
      <Slider orientation={orientation} testID="rail" onLayout={root}>
        <Slider.Thumb testID="mark" onLayout={thumb} />
      </Slider>
    )
    const layout = { nativeEvent: { layout: { width: 100, height: 45 } } }
    act(() => {
      page.getByTestId('rail').props.onLayout(layout)
      page.getByTestId('mark').props.onLayout(layout)
    })
    expect(root).toHaveBeenCalledOnce()
    expect(thumb).toHaveBeenCalledOnce()
  }
)

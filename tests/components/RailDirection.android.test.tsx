import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { test, expect, vi } from 'vitest'
import { Slider } from '@thestralui/ui/components/forms/slider/index'

import { render } from '@testing-library/react-native'
const config = createThestralUI(getDefaultThestralUIConfig('native'))
const mount = (children: React.ReactNode) =>
  render(<ThestralUIProvider config={config}>{children}</ThestralUIProvider>)

const I18nManager = vi.hoisted(() => ({ isRTL: false }))
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  I18nManager,
}))
test('the slider follows system RTL and respects explicit LTR', () => {
  const saved = I18nManager.isRTL
  I18nManager.isRTL = true
  try {
    const page = mount(
      <>
        <Slider native />
        <Slider native dir="ltr" />
        <Slider defaultValue={[30]}>
          <Slider.Thumb testID="mark" />
        </Slider>
      </>
    )
    const hosts = page.UNSAFE_root.findAllByType('MaterialInputView' as never)
    expect(hosts.map((x) => x.props.configuration.direction)).toEqual(['rtl', 'ltr'])
    expect(page.getByTestId('mark').props.style.right).toBe('30%')
  } finally {
    I18nManager.isRTL = saved
  }
})

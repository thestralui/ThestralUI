import './SliderConfiguration.native.test'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('locked range indices reach Material and invalidate stale gesture bindings', () => {
  const scene = (locked: boolean) => (
    <ThestralUIProvider config={config}>
      <Slider native defaultValue={[10, 50, 90]}>
        <Slider.Thumb index={2} disabled={locked} />
        <Slider.Thumb index={0} disabled={locked} />
      </Slider>
    </ThestralUIProvider>
  )
  const page = render(scene(true))
  const current = () =>
    page.UNSAFE_root.findByType('MaterialInputView' as never).props.configuration
  const before = current()
  expect(before.disabledThumbs).toEqual([0, 2])
  expect(before.disabled).toBe(false)
  page.rerender(scene(false))
  expect(current().disabledThumbs).toEqual([])
  expect(current().stepContext).not.toBe(before.stepContext)
})

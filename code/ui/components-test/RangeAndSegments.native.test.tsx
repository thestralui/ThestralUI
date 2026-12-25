import './rangeAndSegmentContracts'
import { resolveControl } from '@thestralui/constants'
import { expect, test } from 'vitest'

test('UIKit has system hosts for single values and declares both multi-value exceptions', () => {
  expect(resolveControl('Slider')).toEqual(resolveControl('SystemSlider'))
  expect(resolveControl('ToggleGroup')).toEqual(resolveControl('SystemSegmentedControl'))
  for (const name of ['SliderRange', 'ToggleGroupMultiple'] as const) {
    expect(resolveControl(name)).toMatchObject({
      kind: 'drawn',
      module: 'react-native',
      view: 'View',
    })
  }
})

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Slider } from '@thestralui/slider'
import { render } from '@testing-library/react-native'
const conf = createThestralUI(getDefaultThestralUIConfig('native'))
test('native slider thumbs preserve individual disabled flags', () => {
  const page = render(
    <ThestralUIProvider config={conf}>
      <Slider native defaultValue={[1, 10]}>
        <Slider.Thumb index={0} disabled />
        <Slider.Thumb index={1} />
      </Slider>
    </ThestralUIProvider>
  )
  const marks = page.UNSAFE_root.findAll(
    (n) => typeof n.type === 'string' && n.props.accessibilityRole === 'adjustable'
  )
  expect(marks.map((n) => !!n.props['aria-disabled'])).toEqual([true, false])
})

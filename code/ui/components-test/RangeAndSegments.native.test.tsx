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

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
import { ComponentContext, createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Slider } from '@thestralui/slider'
import { ToggleGroup } from '@thestralui/toggle-group'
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

test('iOS multi-select segments make room for complete labels at accessibility sizes in a narrow group', () => {
  function sizes(largeText: boolean) {
    return (
      <ThestralUIProvider config={conf}>
        <ComponentContext.Provider largeText={largeText}>
          <ToggleGroup
            native
            type="multiple"
            testID="sizes"
            width={160}
            defaultValue={['s']}
          >
            <ToggleGroup.Item testID="small" value="s">
              Small
            </ToggleGroup.Item>
            <ToggleGroup.Item testID="large" value="l">
              Large
            </ToggleGroup.Item>
          </ToggleGroup>
          <ToggleGroup native type="multiple" testID="fixed-row" orientation="horizontal">
            <ToggleGroup.Item value="a">خيارات الإشعارات</ToggleGroup.Item>
          </ToggleGroup>
        </ComponentContext.Provider>
      </ThestralUIProvider>
    )
  }
  const page = render(sizes(false))
  const style = (id: string) =>
    Object.assign({}, ...[page.getByTestId(id).props.style].flat(Infinity))
  const selected = style('small').backgroundColor
  expect(style('sizes').flexDirection).toBe('row')
  page.rerender(sizes(true))
  expect(style('sizes').flexDirection).toBe('column')
  expect(style('fixed-row').flexDirection).toBe('row')
  for (const text of ['Small', 'Large', 'خيارات الإشعارات']) {
    const label = page.UNSAFE_root.find(
      (n) => typeof n.type === 'string' && n.children.includes(text)
    )
    expect(label.props.numberOfLines).toBeUndefined()
    expect(Object.assign({}, ...[label.props.style].flat(Infinity))).toMatchObject({
      maxWidth: '100%',
      textAlign: 'center',
    })
  }
  expect(style('sizes').height).toBeUndefined()
  expect(style('small').height).toBeUndefined()
  page.rerender(sizes(false))
  expect(style('sizes').flexDirection).toBe('row')
  expect(style('small').backgroundColor).toBe(selected)
  expect(style('large').backgroundColor).not.toBe(selected)
})

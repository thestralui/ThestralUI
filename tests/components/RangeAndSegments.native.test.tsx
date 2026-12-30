import './rangeAndSegmentContracts'
import { resolveControl } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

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

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  ComponentContext,
  createThestralUI,
  ThestralUIProvider,
} from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { fireEvent, render } from '@testing-library/react-native'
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

test('iOS multi-select buttons expose each selected state when toggled independently', () => {
  const page = render(
    <ThestralUIProvider config={conf}>
      <ToggleGroup native type="multiple" defaultValue={['small', 'large']}>
        <ToggleGroup.Item value="small" testID="small">
          Small
        </ToggleGroup.Item>
        <ToggleGroup.Item value="large" testID="large">
          Large
        </ToggleGroup.Item>
      </ToggleGroup>
    </ThestralUIProvider>
  )
  const selection = () =>
    ['small', 'large'].map((id) => {
      const props = page.getByTestId(id).props
      return props['aria-selected'] ?? props.accessibilityState?.selected
    })
  expect(selection()).toEqual([true, true])
  fireEvent.press(page.getByTestId('large'))
  expect(selection()).toEqual([true, false])
  fireEvent.press(page.getByTestId('small'))
  expect(selection()).toEqual([false, false])
  fireEvent.press(page.getByTestId('large'))
  expect(selection()).toEqual([false, true])
})

test('iOS multi-select accessibility follows controlled values and preserves item overrides', () => {
  const change = vi.fn()
  const group = (value: string[]) => (
    <ThestralUIProvider config={conf}>
      <ToggleGroup native type="multiple" value={value} onValueChange={change}>
        <ToggleGroup.Item value="pin" testID="pin" accessibilityState={{ busy: true }}>
          Pin
        </ToggleGroup.Item>
        <ToggleGroup.Item value="watch" testID="watch" aria-selected={false}>
          Watch
        </ToggleGroup.Item>
      </ToggleGroup>
    </ThestralUIProvider>
  )
  const page = render(group(['watch']))
  const selected = (id: string) => {
    const props = page.getByTestId(id).props
    return props['aria-selected'] ?? props.accessibilityState?.selected
  }
  fireEvent.press(page.getByTestId('pin'))
  expect(change).toHaveBeenCalledExactlyOnceWith(['watch', 'pin'])
  expect(selected('pin')).toBe(false)
  page.rerender(group(['watch', 'pin']))
  expect(selected('pin')).toBe(true)
  expect(page.getByTestId('pin').props.accessibilityState.busy).toBe(true)
  expect(selected('watch')).toBe(false)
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

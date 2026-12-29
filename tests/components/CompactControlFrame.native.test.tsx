import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { pressEvent } from '@thestralui/fake-react-native/pressEvent'
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer'
import { Checkbox, RadioGroup, Slider, Switch } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const minimum = android ? 48 : 44

function style(node: ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}

test('compact marks retain their sizes and the larger hosts own interaction', async () => {
  const checked = vi.fn()
  const selected = vi.fn()
  const toggled = vi.fn()
  let tree!: TestRenderer.ReactTestRenderer
  await act(async () => {
    tree = TestRenderer.create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Checkbox size="xs" testID="check" onCheckedChange={checked} />
        <RadioGroup onValueChange={selected}>
          <RadioGroup.Item size="sm" testID="radio" value="one" />
        </RadioGroup>
        <Switch testID="switch" onCheckedChange={toggled}>
          <Switch.Thumb testID="knob" />
        </Switch>
        <Slider dir="rtl" defaultValue={android ? [20] : [20, 80]} width={180}>
          <Slider.Track />
          {!android && <Slider.Thumb index={0} testID="rtl-start" />}
          <Slider.Thumb index={android ? 0 : 1} testID="thumb" />
        </Slider>
        {android && (
          <>
            <Slider dir="ltr" defaultValue={[20, 80]} width={180}>
              <Slider.Track />
              <Slider.Thumb index={0} testID="ltr-start" />
              <Slider.Thumb index={1} testID="ltr-end" />
            </Slider>
            <Slider dir="rtl" defaultValue={[80]} width={180}>
              <Slider.Track />
              <Slider.Thumb index={0} testID="rtl-end" />
            </Slider>
          </>
        )}
        <Slider orientation="vertical" defaultValue={[20]} height={180}>
          <Slider.Track />
          <Slider.Thumb index={0} testID="tall-thumb" minHeight={64} />
        </Slider>
        <Checkbox testID="fluid" width="50%" height={32} />
        <Checkbox testID="flex" flex={1} width={58} height={34} />
        <Checkbox testID="custom" width={58} height={34} />
      </ThestralUIProvider>
    )
  })
  const host = (id: string) =>
    tree.root.find((node) => Object.is(node.type, 'View') && node.props.testID === id)
  try {
    const sizes = [
      ['check', 17, 17],
      ['radio', 20, 20],
      ['switch', 42, 22],
      ['thumb', 20, 20],
      ['custom', 58, 34],
    ] as const
    for (const [id, width, height] of sizes) {
      const control = host(id)
      expect(style(control), id).toMatchObject({ minWidth: minimum, minHeight: minimum })
      const mark = control.find(
        (node) =>
          Object.is(node.type, 'View') &&
          node.props.accessible === false &&
          style(node).width === width
      )
      expect(style(mark), id).toMatchObject({ width, height })
    }
    expect(style(host('knob'))).toMatchObject({ width: 18, height: 18 })
    expect(style(host('fluid'))).toMatchObject({ width: '50%', height: 32 })
    expect(style(host('flex'))).toMatchObject({ flex: 1, width: 58, height: 34 })

    const thumb = host('thumb')
    const thumbStyle = style(thumb)
    if (android) {
      // A 20-point mark is inset 3 points at 20% and 80%. The complete
      // translation, including that inset, mirrors around the track center.
      expect(style(host('ltr-start')).transform).toContainEqual({ translateX: -7 })
      expect(style(host('ltr-end')).transform).toContainEqual({ translateX: -13 })
      expect(thumbStyle.right).toBe('20%')
      expect(thumbStyle.transform).toContainEqual({ translateX: 7 })
      expect(style(host('rtl-end')).right).toBe('80%')
      expect(style(host('rtl-end')).transform).toContainEqual({ translateX: 13 })
    } else {
      // Both endpoints of one iOS range must mirror their LTR insets.
      const start = style(host('rtl-start'))
      expect(start.right).toBe('20%')
      expect(start.transform).toContainEqual({ translateX: 7 })
      expect(start.marginStart ?? start.marginLeft).toBe(-(minimum - 20) / 2)
      expect(thumbStyle.right).toBe('80%')
      expect(thumbStyle.transform).toContainEqual({ translateX: 13 })
    }
    expect(thumbStyle.marginStart ?? thumbStyle.marginLeft).toBe(-(minimum - 20) / 2)
    const tallThumb = style(host('tall-thumb'))
    expect(tallThumb.minHeight).toBe(64)
    expect(tallThumb.marginTop).toBe(0)
    const track = host('switch').find(
      (node) =>
        Object.is(node.type, 'View') &&
        typeof node.props.onLayout === 'function' &&
        !node.props.testID
    )
    await act(async () => {
      track.props.onLayout({ nativeEvent: { layout: { width: 38, height: 18 } } })
      host('knob').props.onLayout({ nativeEvent: { layout: { width: 18, height: 18 } } })
    })
    for (const id of ['check', 'radio', 'switch']) {
      const control = host(id)
      await act(async () => {
        expect(control.props.onStartShouldSetResponder(pressEvent())).toBe(true)
        control.props.onResponderGrant(pressEvent())
        control.props.onResponderRelease(pressEvent())
      })
    }
    expect(checked).toHaveBeenCalledWith(true)
    expect(selected).toHaveBeenCalledWith('one')
    expect(toggled).toHaveBeenCalledWith(true)
    expect(style(host('knob')).transform).toContainEqual({ translateX: 20 })
  } finally {
    await act(async () => tree.unmount())
  }
})

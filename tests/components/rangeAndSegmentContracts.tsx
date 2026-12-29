import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { resolveControl } from 'thestralui/styling'
import { createThestralUI, ThestralUIProvider, Text, View } from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { ToggleGroup } from '@thestralui/ui/components/actions/toggle-group/index'
import { useState } from 'react'
import {
  act,
  create,
  type ReactTestInstance,
  type ReactTestRenderer,
} from 'react-test-renderer'
import { afterEach, expect, test, vi } from 'vitest'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: {
    OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios',
    Version: process.env.TEST_NATIVE_PLATFORM === 'android' ? 31 : 26,
  },
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const input = android ? 'MaterialInputView' : 'SystemInputView'
let tree: ReactTestRenderer | undefined

function frame(children: React.ReactNode) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <View width={160} testID="card">
        {children}
      </View>
    </ThestralUIProvider>
  )
}

async function card(children: React.ReactNode) {
  await act(async () => {
    tree = create(frame(children))
  })
  const root = tree!.root
  const host = (id: string) =>
    root.find((node) => typeof node.type === 'string' && node.props.testID === id)
  const width = styles(host('card')).width
  expect(width).toBe(160)
  return { root, host, width }
}

function styles(node: ReactTestInstance) {
  return Object.assign({}, ...[node.props.style].flat(Infinity))
}

afterEach(async () => {
  await act(async () => tree?.unmount())
  tree = undefined
  vi.restoreAllMocks()
})

const items = (
  <>
    <ToggleGroup.Item value="one" testID="one">
      <Text>One</Text>
    </ToggleGroup.Item>
    <ToggleGroup.Item value="two" testID="two">
      <Text>Two</Text>
    </ToggleGroup.Item>
    <ToggleGroup.Item value="three" testID="three" disabled>
      <Text>Three</Text>
    </ToggleGroup.Item>
  </>
)

test.each([undefined, false, android ? ('ios' as const) : ('android' as const)])(
  'native=%s keeps the authored slider and toggle group parts',
  async (native) => {
    const { root, host } = await card(
      <>
        <Slider native={native} defaultValue={[20, 80]}>
          <Slider.Track testID="track" />
          <Slider.Thumb index={0} testID="start" />
          <Slider.Thumb index={1} testID="end" />
        </Slider>
        <ToggleGroup native={native} type="single">
          {items}
        </ToggleGroup>
      </>
    )
    expect(root.findAllByType(input as never)).toHaveLength(0)
    for (const id of ['track', 'start', 'end', 'one', 'two', 'three'])
      expect(host(id)).toBeDefined()
  }
)

test('one native slider and one native group stay inside a 160px card and reconcile edits', async () => {
  const slide = vi.fn()
  const toggle = vi.fn()
  const { root, host } = await card(
    <>
      <Slider
        native={['mobile']}
        testID="volume"
        min={0}
        max={5}
        step={0.5}
        value={[2]}
        onValueChange={slide}
      />
      <ToggleGroup
        native
        type="single"
        defaultValue="two"
        testID="choice"
        onValueChange={toggle}
      >
        {items}
      </ToggleGroup>
    </>
  )
  const controls = root.findAllByType(input as never)
  expect(controls).toHaveLength(2)
  for (const control of controls) {
    expect(styles(control)).toMatchObject({ alignSelf: 'stretch', maxWidth: '100%' })
  }
  const slider = host('volume')
  const segments = host('choice')
  expect(slider.props.configuration).toMatchObject({
    kind: 'slider',
    min: 0,
    max: 5,
    step: 0.5,
  })
  expect(segments.props.configuration).toMatchObject({
    kind: 'segments',
    value: 'two',
    fullWidth: true,
    options: [
      { label: 'One', value: 'one', testID: 'one' },
      { label: 'Two', value: 'two', testID: 'two' },
      { label: 'Three', value: 'three', disabled: true },
    ],
  })
  const stale = slider.props.onInputChange
  await act(async () => stale({ nativeEvent: { value: android ? '3.2' : 3.2 } }))
  expect(slide).toHaveBeenCalledExactlyOnceWith([3])
  expect(slider.props.configuration.value).toBe(android ? '2' : 2)
  await act(async () => stale({ nativeEvent: { value: 4 } }))
  expect(slide).toHaveBeenCalledTimes(1)
  await act(async () => segments.props.onInputChange({ nativeEvent: { value: 'three' } }))
  expect(toggle).not.toHaveBeenCalled()
  await act(async () => segments.props.onInputChange({ nativeEvent: { value: 'one' } }))
  expect(toggle).toHaveBeenCalledExactlyOnceWith('one')
  expect(segments.props.configuration.value).toBe('one')
})

test.each([
  { target: 'starting value', destination: 40 },
  { target: 'last accepted value', destination: 50 },
])('a native slider reports the release back at its $target', async ({ destination }) => {
  const positions = (position: number) => (android ? [position, 80] : [position])
  const changes = vi.fn()
  function Owner() {
    const [committed, setCommitted] = useState(positions(40))
    const [preview, setPreview] = useState(committed)
    return (
      <>
        <Slider
          native
          testID="volume"
          value={committed}
          onValueChange={(next) => {
            changes(next)
            setPreview(next)
            if (next[0] === 50) setCommitted(next)
          }}
        />
        <Text testID="preview">{preview.join(',')}</Text>
      </>
    )
  }
  const { host } = await card(<Owner />)
  const slider = host('volume')
  let count = 0
  const send = (from: number, to: number) => {
    const { stepContext, sliderID } = slider.props.configuration
    slider.props.onInputChange({
      nativeEvent: android
        ? {
            stepContext,
            previousValue: JSON.stringify(positions(from)),
            value: JSON.stringify(positions(to)),
          }
        : { stepContext, sliderID, sliderEventCount: ++count, value: to },
    })
  }
  if (destination === 50) await act(async () => send(40, 50))
  if (android) {
    // Material can queue both thumb movements before React commits either.
    await act(async () => {
      send(destination, 60)
      send(60, destination)
    })
  } else {
    // Preview changes render the owner while the bound value still lags.
    await act(async () => send(destination, 60))
    expect(host('preview').children).toEqual(['60'])
    await act(async () => send(60, destination))
  }
  const edits = destination === 50 ? [50, 60, 50] : [60, 40]
  expect(changes.mock.calls).toEqual(edits.map((x) => [positions(x)]))
  expect(host('preview').children).toEqual([positions(destination).join(',')])
})

if (!android) {
  test('a continuous UISlider drag delivers every sample through release before UIKit receives the next binding', async () => {
    const slide = vi.fn()
    const { host } = await card(
      <Slider native testID="volume" defaultValue={[40]} onValueChange={slide} />
    )
    const slider = host('volume')
    const { onInputChange, configuration } = slider.props
    const { stepContext, sliderID } = configuration
    expect(stepContext).toBeTruthy()
    expect(sliderID).toBeTruthy()
    expect(configuration.sliderEventCount).toBe(0)
    // The first sample commits in React while UIKit is still tracking using
    // the original configuration. Fabric can dispatch to either listener.
    for (const [index, value] of [50, 74, 100].entries()) {
      const dispatch = value === 74 ? onInputChange : slider.props.onInputChange
      const sliderEventCount = index + 1
      await act(async () =>
        dispatch({ nativeEvent: { value, stepContext, sliderID, sliderEventCount } })
      )
      expect(slider.props.configuration).toMatchObject({
        value,
        sliderID,
        sliderEventCount,
      })
      expect(slider.props.configuration.stepContext).not.toBe(stepContext)
    }
    await act(async () =>
      slider.props.onInputChange({
        nativeEvent: {
          value: 4,
          stepContext,
          sliderID: 'another field',
          sliderEventCount: 4,
        },
      })
    )
    expect(slider.props.configuration).toMatchObject({ value: 100, sliderEventCount: 3 })
    expect(slide.mock.calls).toEqual([[[50]], [[74]], [[100]]])
  })

  test.each([
    { samples: [100], edits: [100] },
    { samples: [75, 75.1, 40], edits: [75, 40] },
  ])(
    'a debounced UISlider owner receives $edits before acknowledging the release',
    async ({ samples, edits }) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const slide = vi.fn()
      let timer: ReturnType<typeof setTimeout> | undefined
      function Debounced() {
        const [volume, setVolume] = useState([40])
        return (
          <Slider
            native
            testID="volume"
            value={volume}
            onValueChange={(next) => {
              slide(next)
              clearTimeout(timer)
              timer = setTimeout(() => setVolume(next), 100)
            }}
          />
        )
      }
      try {
        const { host } = await card(<Debounced />)
        const slider = host('volume')
        const initial = slider.props.configuration
        const { sliderID, stepContext } = initial
        for (const [index, value] of samples.entries()) {
          await act(async () =>
            slider.props.onInputChange({
              nativeEvent: { value, stepContext, sliderID, sliderEventCount: index + 1 },
            })
          )
        }
        expect(slide.mock.calls).toEqual(edits.map((value) => [[value]]))
        expect(slider.props.configuration).toBe(initial)
        await act(async () =>
          slider.props.onInputSize({ nativeEvent: { width: 160, height: 48 } })
        )
        expect(slider.props.configuration).toMatchObject({
          value: 40,
          sliderEventCount: 0,
        })
        await act(async () => {
          vi.advanceTimersByTime(100)
        })
        expect(slider.props.configuration).toMatchObject({
          value: edits.at(-1),
          sliderID,
          sliderEventCount: samples.length,
        })
      } finally {
        clearTimeout(timer)
        vi.useRealTimers()
      }
    }
  )

  test('an owner can reject a UISlider edit while acknowledging its latest position', async () => {
    const slide = vi.fn()
    function Rejecting() {
      return <Slider native testID="volume" value={[40]} onValueChange={slide} />
    }
    const { host } = await card(<Rejecting />)
    const reject = () => tree!.update(frame(<Rejecting />))
    const slider = host('volume')
    const { stepContext, sliderID } = slider.props.configuration
    for (const [index, value] of [70, 95].entries()) {
      const sliderEventCount = index + 1
      await act(async () =>
        slider.props.onInputChange({
          nativeEvent: { value, stepContext, sliderID, sliderEventCount },
        })
      )
      expect(slider.props.configuration.sliderEventCount).toBe(index)
      await act(async () => reject())
      expect(slider.props.configuration).toMatchObject({
        value: 40,
        sliderID,
        sliderEventCount,
      })
    }
    expect(slide.mock.calls).toEqual([[[70]], [[95]]])
  })
}

test.each(['ltr', 'rtl'] as const)(
  'multiple selection and range in %s use a single native track or the declared iOS controls',
  async (dir) => {
    const slide = vi.fn()
    const toggle = vi.fn()
    const { root, host, width } = await card(
      <>
        <Slider
          native
          testID="range"
          dir={dir}
          defaultValue={[0, 100]}
          step={2}
          minStepsBetweenThumbs={2}
          onValueChange={slide}
        />
        <ToggleGroup
          native
          testID="group"
          dir={dir}
          type="multiple"
          value={['one']}
          onValueChange={toggle}
        >
          {items}
        </ToggleGroup>
      </>
    )
    for (const component of ['SliderRange', 'ToggleGroupMultiple'] as const) {
      expect(resolveControl(component).kind).toBe(android ? 'native' : 'drawn')
    }
    for (const id of ['range', 'group']) {
      expect(styles(host(id))).toMatchObject({ alignSelf: 'stretch', maxWidth: '100%' })
    }
    if (android) {
      expect(root.findAllByType(input as never)).toHaveLength(2)
      const range = host('range')
      const group = host('group')
      expect(range.props.configuration).toMatchObject({
        kind: 'range',
        direction: dir,
        value: '[0,100]',
        minStepsBetweenThumbs: 2,
      })
      expect(group.props.configuration).toMatchObject({
        kind: 'multiSegments',
        direction: dir,
        value: '["one"]',
      })
      for (const value of ['[22,24]', '[80,20]', '[2]', '[null,100]']) {
        await act(async () => range.props.onInputChange({ nativeEvent: { value } }))
      }
      expect(slide).not.toHaveBeenCalled()
      await act(async () =>
        range.props.onInputChange({ nativeEvent: { value: '[2,100]' } })
      )
      expect(range.props.configuration.value).toBe('[2,100]')
      await act(async () =>
        group.props.onInputChange({ nativeEvent: { value: '["one","three"]' } })
      )
      expect(toggle).not.toHaveBeenCalled()
      await act(async () =>
        group.props.onInputChange({ nativeEvent: { value: '["one","two"]' } })
      )
      expect(group.props.configuration.value).toBe('["one"]')
    } else {
      expect(root.findAllByType(input as never)).toHaveLength(0)
      const thumbs = root.findAll(
        (node) =>
          typeof node.type === 'string' && node.props.accessibilityRole === 'adjustable'
      )
      expect(thumbs).toHaveLength(2)
      for (const thumb of thumbs) {
        const style = styles(thumb)
        const move =
          style.transform?.find((entry: any) => 'translateX' in entry)?.translateX ?? 0
        const edge = dir === 'rtl' ? style.right : style.left
        const offset = (parseFloat(edge) / 100) * width + (dir === 'rtl' ? -move : move)
        expect(offset).toBeGreaterThanOrEqual(0)
        expect(offset + style.width).toBeLessThanOrEqual(width)
      }
      await act(async () =>
        thumbs[0].props.onAccessibilityAction({
          nativeEvent: { actionName: 'increment' },
        })
      )
      const second = root
        .findAll((node) => node.props.testID === 'two' && node.props.onPress)
        .at(-1)!
      await act(async () => second.props.onPress({}))
      expect(styles(host('two'))).toMatchObject({ minWidth: 0 })
    }
    expect(slide).toHaveBeenCalledExactlyOnceWith([2, 100])
    expect(toggle).toHaveBeenCalledExactlyOnceWith(['one', 'two'])
  }
)

test('vertical sliders use the native axis on Material and a rotated UISlider on UIKit', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const change = vi.fn()
  const { host } = await card(
    <>
      <Slider
        native
        testID="slider"
        orientation="vertical"
        disabled
        onValueChange={change}
      />
      <ToggleGroup
        native
        testID="segments"
        type="single"
        orientation="vertical"
        disabled
        onValueChange={change}
      >
        {items}
      </ToggleGroup>
    </>
  )
  for (const id of ['slider', 'segments']) {
    const control = host(id)
    expect(control.props.configuration).toMatchObject({
      orientation: android ? 'vertical' : 'horizontal',
      disabled: true,
    })
    await act(async () =>
      control.props.onInputChange({ nativeEvent: { value: id === 'slider' ? 2 : 'one' } })
    )
  }
  expect(change).not.toHaveBeenCalled()
  if (android) expect(styles(host('slider'))).toMatchObject({ width: 48, height: 160 })
  else {
    const slider = host('slider')
    expect(styles(slider)).toMatchObject({
      width: 160,
      height: 44,
      transform: [{ rotate: '-90deg' }],
    })
    let parent = slider.parent
    while (parent && typeof parent.type !== 'string') parent = parent.parent
    expect(styles(parent!)).toMatchObject({ width: 44, height: 160 })
    await act(async () =>
      parent!.props.onLayout({ nativeEvent: { layout: { height: 180 } } })
    )
    expect(styles(slider)).toMatchObject({ width: 180, maxWidth: 180, height: 44 })
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('UISlider'))
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('UISegmentedControl'))
  }
})

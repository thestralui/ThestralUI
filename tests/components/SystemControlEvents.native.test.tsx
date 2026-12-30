import { act, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { expect, test, vi } from 'vitest'

const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const type = (android ? 'MaterialInputView' : 'SystemInputView') as never
const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('the system slider reports contact separately from edits and ignores stale bindings', () => {
  const record = vi.fn()
  const change = vi.fn()
  const scene = (name: string) => (
    <ThestralUIProvider config={config}>
      <Slider
        native
        testID={name}
        min={1}
        max={9}
        step={0.5}
        value={[3]}
        onSlideStart={(_, position, target) => record('start', position, target)}
        onSlideMove={(_, position) => record('move', position)}
        onSlideEnd={(_, position) => record('end', position)}
        onValueChange={change}
      />
    </ThestralUIProvider>
  )
  const page = render(scene('gain'))
  const host = page.UNSAFE_root.findByType(type)
  const { configuration, onInputSlide } = host.props
  expect(configuration.onSlideStart).toBeUndefined()
  expect(configuration.slideID).toBeTruthy()
  const emit = (phase: string, position: number) =>
    act(() =>
      onInputSlide({
        nativeEvent: {
          phase,
          position,
          slideID: configuration.slideID,
        },
      })
    )
  emit('start', 3)
  emit('move', 3.5)
  emit('end', 3.5)
  page.rerender(scene('level'))
  emit('start', 5)
  expect(record.mock.calls).toEqual([
    ['start', 3, 'thumb'],
    ['move', 3.5],
    ['end', 3.5],
  ])
  expect(change).not.toHaveBeenCalled()
})

test('independent native radio cells share an ordered group and retain external label fallbacks', () => {
  const scene = (values: string[]) => (
    <ThestralUIProvider config={config}>
      <RadioGroup native gap={4}>
        {values.map((value) => (
          <RadioGroup.Item
            key={value}
            value={value}
            labelledBy={value + '-caption'}
            accessibilityLabel={value}
          />
        ))}
      </RadioGroup>
    </ThestralUIProvider>
  )
  const page = render(scene(['Bus', 'Train', 'Rail']))
  const cells = () =>
    page.UNSAFE_root.findAllByType(type).map((node) => node.props.configuration)
  const group = cells()[0].radioGroupID
  expect(group).toBeTruthy()
  expect(cells()[1]).toMatchObject({
    radioGroupID: group,
    radioIndex: 1,
    radioCount: 3,
    label: '',
    accessibilityLabel: 'Train',
    labelledBy: 'Train-caption',
  })
  page.rerender(scene(['Train', 'Bus']))
  expect(cells()[0]).toMatchObject({
    radioGroupID: group,
    radioIndex: 0,
    radioCount: 2,
    accessibilityLabel: 'Train',
  })
})

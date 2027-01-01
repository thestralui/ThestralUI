import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Slider } from '@thestralui/ui/components/forms/slider/index'
import { render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { Slider as StyledSlider } from '@thestralui/ui/components/forms/slider/slider.skin'

vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: {
    OS: process.env.TEST_NATIVE_PLATFORM ?? 'ios',
    Version: process.env.TEST_NATIVE_PLATFORM === 'android' ? 31 : 26,
  },
  processColor: (color: string) =>
    color?.startsWith('#') ? Number.parseInt('ff' + color.slice(1), 16) : undefined,
}))

const config = createThestralUI(getDefaultThestralUIConfig('native'))
const android = process.env.TEST_NATIVE_PLATFORM === 'android'
const input = android ? 'MaterialInputView' : 'SystemInputView'
const frame = (children: React.ReactNode) => (
  <ThestralUIProvider config={config} defaultTheme="light">
    {children}
  </ThestralUIProvider>
)

test('native tracks and thumbs receive authored dimensions and colors, then reset', () => {
  const page = render(
    frame(
      <Slider native size={28} value={[10]}>
        <Slider.Track backgroundColor="#336699" height={7}>
          <Slider.TrackActive style={{ backgroundColor: '#ffbb00' }} />
        </Slider.Track>
        <Slider.Thumb size={30} backgroundColor="#003344" />
      </Slider>
    )
  )
  const current = () => page.UNSAFE_root.findByType(input as never).props.configuration
  expect(current()).toMatchObject({
    thumbSize: 30,
    trackHeight: 7,
    sliderThumbTint: 0xff003344 | 0,
    sliderTrackTint: 0xff336699 | 0,
    sliderActiveTint: 0xffffbb00 | 0,
  })
  page.rerender(frame(<Slider native size={28} value={[10]} />))
  expect(current().thumbSize).toBe(28)
  expect(current().sliderTrackTint).toBeUndefined()
  expect(current().sliderThumbTint).toBeUndefined()
  expect(current().sliderActiveTint).toBeUndefined()
  page.rerender(frame(<StyledSlider native size="xl" value={[10]} />))
  expect(current()).toMatchObject({ thumbSize: 28, trackHeight: 8 })
  page.rerender(frame(<StyledSlider native value={[10]} />))
  expect(current().thumbSize).toBeUndefined()
  expect(current().trackHeight).toBeUndefined()
})

test('native single thumbs retain value text, hint and caption reference', () => {
  const page = render(
    frame(
      <Slider native value={[5]}>
        <Slider.Thumb
          index={0}
          aria-valuetext="Medium"
          accessibilityHint="Temperature"
          aria-labelledby="temperature"
        />
      </Slider>
    )
  )
  const current = () => page.UNSAFE_root.findByType(input as never).props.configuration
  expect(current().thumbs).toEqual([
    { valueText: 'Medium', hint: 'Temperature', labelledBy: 'temperature' },
  ])
  page.rerender(frame(<Slider native value={[6]} />))
  expect(current().thumbs?.[0]?.valueText).toBeUndefined()
})

test('range speech follows thumb indices, including authored RN accessibility values', () => {
  const page = render(
    frame(
      <Slider native value={[10, 90]}>
        <>
          <Slider.Thumb
            index={1}
            accessibilityValue={{ text: 'Hot' }}
            accessibilityHint="Upper"
          />
          <Slider.Thumb
            index={0}
            aria-valuetext="Cold"
            accessibilityLabelledBy="temperature"
          />
        </>
      </Slider>
    )
  )
  if (android) {
    const { thumbs } = page.UNSAFE_root.findByType(input as never).props.configuration
    expect(thumbs).toEqual([
      { valueText: 'Cold', labelledBy: 'temperature' },
      { valueText: 'Hot', hint: 'Upper' },
    ])
  } else {
    const thumbs = page.UNSAFE_root.findAll(
      (node) =>
        typeof node.type === 'string' && node.props.accessibilityRole === 'adjustable'
    )
    expect(thumbs[0].props).toMatchObject({
      'aria-valuetext': 'Cold',
      'aria-labelledby': 'temperature',
    })
    expect(thumbs[1].props).toMatchObject({
      'aria-valuetext': 'Hot',
      accessibilityHint: 'Upper',
    })
  }
})

test('a native range resolves root tint and lets an explicit active track win', () => {
  const scene = (active?: string, tint?: string) =>
    frame(
      <StyledSlider native value={[20, 80]} tint={tint}>
        <StyledSlider.Track>
          <StyledSlider.TrackActive style={{ backgroundColor: active }} />
        </StyledSlider.Track>
      </StyledSlider>
    )
  const page = render(scene(undefined, '#d04483'))
  const expectActive = (color: string) => {
    if (android) {
      const { configuration } = page.UNSAFE_root.findByType(input as never).props
      expect(configuration.sliderActiveTint).toBe(
        Number.parseInt('ff' + color.slice(1), 16) | 0
      )
    } else {
      const active = page.UNSAFE_root.find((node) => {
        if (typeof node.type !== 'string') return false
        const style = Object.assign({}, ...[node.props.style].flat(Infinity))
        return style.left === '20%' && style.right === '20%'
      })
      const style = Object.assign({}, ...[active.props.style].flat(Infinity))
      expect(style.backgroundColor).toBe(color)
    }
  }
  expectActive('#d04483')
  page.rerender(scene('#3d7042', '#d04483'))
  expectActive('#3d7042')
  page.rerender(frame(<Slider native tint="#457393" value={[20]} />))
  expect(page.UNSAFE_root.findByType(input as never).props.configuration).toMatchObject({
    sliderActiveTint: 0xff457393 | 0,
  })
})

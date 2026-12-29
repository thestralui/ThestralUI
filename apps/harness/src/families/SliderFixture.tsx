import { SliderActiveFrame, SliderTrackFrame, SliderThumbFrame } from 'thestralui/slider'
import { Slider, YStack } from 'thestralui'

export function SliderFixture() {
  return (
    <YStack gap="4" items="center">
      {(['horizontal', 'vertical'] as const).map((orientation) => (
        <Slider
          aria-label={orientation}
          key={orientation}
          orientation={orientation}
          defaultValue={[50]}
          min={0}
          max={100}
          width={orientation === 'horizontal' ? 220 : 30}
          height={orientation === 'vertical' ? 180 : 30}
        >
          <SliderTrackFrame testID="slider-track">
            <SliderActiveFrame testID="slider-track-active" />
          </SliderTrackFrame>
          <SliderThumbFrame index={0} aria-label={orientation + ' value'} />
        </Slider>
      ))}
    </YStack>
  )
}

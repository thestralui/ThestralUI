import { Slider, YStack } from 'thestralui'

export function SliderFixture() {
  return (
    <YStack gap="4" items="center">
      {(['horizontal', 'vertical'] as const).map((orientation) => (
        <Slider
          key={orientation}
          orientation={orientation}
          defaultValue={[50]}
          min={0}
          max={100}
          width={orientation === 'horizontal' ? 220 : 30}
          height={orientation === 'vertical' ? 180 : 30}
        >
          <Slider.Track testID="slider-track">
            <Slider.TrackActive testID="slider-track-active" />
          </Slider.Track>
          <Slider.Thumb index={0} aria-label={orientation + ' value'} />
        </Slider>
      ))}
    </YStack>
  )
}

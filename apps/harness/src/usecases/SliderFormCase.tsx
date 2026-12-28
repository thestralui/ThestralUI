import { Slider, YStack } from 'thestralui'

export function SliderFormCase() {
  return (
    <YStack width={240} padding="3">
      <form data-testid="slider-form" aria-label="Bounds">
        <Slider name="range" defaultValue={[10, 90]}>
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          <Slider.Thumb aria-label="Minimum" index={0} />
          <Slider.Thumb aria-label="Maximum" index={1} />
        </Slider>
      </form>
    </YStack>
  )
}

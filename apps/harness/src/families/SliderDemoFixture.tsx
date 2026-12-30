import {
  Slider as PackageSlider,
  SliderActive as PackageSliderActive,
  SliderActiveFrame as PackageSliderActiveFrame,
  SliderContext as PackageSliderContext,
  SliderFrame as PackageSliderFrame,
  SliderThumb as PackageSliderThumb,
  SliderThumbFrame as PackageSliderThumbFrame,
  SliderTrack as PackageSliderTrack,
  SliderTrackFrame as PackageSliderTrackFrame,
  Range as PackageRange,
  Thumb as PackageThumb,
  Track as PackageTrack,
} from '@thestralui/ui/components/forms/slider/index'
import {
  Slider as UiSlider,
  SliderActive as UiSliderActive,
  SliderActiveFrame as UiSliderActiveFrame,
  SliderContext as UiSliderContext,
  SliderFrame as UiSliderFrame,
  SliderThumb as UiSliderThumb,
  SliderThumbFrame as UiSliderThumbFrame,
  SliderTrack as UiSliderTrack,
  SliderTrackFrame as UiSliderTrackFrame,
  Range as UiRange,
  Thumb as UiThumb,
  Track as UiTrack,
} from 'thestralui/unstyled'
import {
  Slider as BundleSlider,
  SliderActive as BundleSliderActive,
  SliderActiveFrame as BundleSliderActiveFrame,
  SliderContext as BundleSliderContext,
  SliderFrame as BundleSliderFrame,
  SliderThumb as BundleSliderThumb,
  SliderThumbFrame as BundleSliderThumbFrame,
  SliderTrack as BundleSliderTrack,
  SliderTrackFrame as BundleSliderTrackFrame,
  Range as BundleRange,
  Thumb as BundleThumb,
  Track as BundleTrack,
  Text,
  YStack,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Slider: PackageSlider,
    SliderActive: PackageSliderActive,
    SliderActiveFrame: PackageSliderActiveFrame,
    SliderContext: PackageSliderContext,
    SliderFrame: PackageSliderFrame,
    SliderThumb: PackageSliderThumb,
    SliderThumbFrame: PackageSliderThumbFrame,
    SliderTrack: PackageSliderTrack,
    SliderTrackFrame: PackageSliderTrackFrame,
    Range: PackageRange,
    Thumb: PackageThumb,
    Track: PackageTrack,
  },
  {
    label: 'UI',
    Slider: UiSlider,
    SliderActive: UiSliderActive,
    SliderActiveFrame: UiSliderActiveFrame,
    SliderContext: UiSliderContext,
    SliderFrame: UiSliderFrame,
    SliderThumb: UiSliderThumb,
    SliderThumbFrame: UiSliderThumbFrame,
    SliderTrack: UiSliderTrack,
    SliderTrackFrame: UiSliderTrackFrame,
    Range: UiRange,
    Thumb: UiThumb,
    Track: UiTrack,
  },
  {
    label: 'Bundle',
    Slider: BundleSlider,
    SliderActive: BundleSliderActive,
    SliderActiveFrame: BundleSliderActiveFrame,
    SliderContext: BundleSliderContext,
    SliderFrame: BundleSliderFrame,
    SliderThumb: BundleSliderThumb,
    SliderThumbFrame: BundleSliderThumbFrame,
    SliderTrack: BundleSliderTrack,
    SliderTrackFrame: BundleSliderTrackFrame,
    Range: BundleRange,
    Thumb: BundleThumb,
    Track: BundleTrack,
  },
]

type Parts = (typeof variants)[number]

function Level({ SliderContext }: Parts) {
  const { values } = SliderContext.useStyledContext()
  return (
    <Text position="absolute" bottom="100%">
      {values.length === 1
        ? 'Volume ' + values[0] + '%'
        : 'Quiet hours ' + values[0] + ' to ' + values[1]}
    </Text>
  )
}

export function SliderDemoFixture() {
  return (
    <DemoVariants title="Set a listening range" variants={variants}>
      {(parts) => {
        const {
          Slider,
          SliderActive,
          SliderActiveFrame,
          SliderFrame,
          SliderThumb,
          SliderThumbFrame,
          SliderTrack,
          SliderTrackFrame,
          Range,
          Thumb,
          Track,
        } = parts
        return (
          <YStack gap="4">
            <Slider asChild defaultValue={[40]} step={5}>
              <SliderFrame height={40} mt="6">
                <Level {...parts} />
                <SliderTrack asChild>
                  <SliderTrackFrame height={8} bg="color-5" borderRadius="3">
                    <SliderActive asChild>
                      <SliderActiveFrame bg="color" />
                    </SliderActive>
                  </SliderTrackFrame>
                </SliderTrack>
                <SliderThumb aria-label="Volume" index={0} asChild>
                  <SliderThumbFrame
                    width={24}
                    height={24}
                    circular
                    borderWidth={2}
                    borderColor="color"
                    bg="background"
                  />
                </SliderThumb>
              </SliderFrame>
            </Slider>
            <Slider
              defaultValue={[8, 17]}
              min={0}
              max={24}
              minStepsBetweenThumbs={1}
              height={40}
              mt="6"
            >
              <Level {...parts} />
              <Track height={8} bg="color-5" borderRadius="3">
                <Range bg="color" />
              </Track>
              <Thumb
                index={0}
                aria-label="Start hour"
                width={24}
                height={24}
                circular
                bg="color"
              />
              <Thumb
                index={1}
                aria-label="End hour"
                width={24}
                height={24}
                circular
                bg="color"
              />
            </Slider>
          </YStack>
        )
      }}
    </DemoVariants>
  )
}

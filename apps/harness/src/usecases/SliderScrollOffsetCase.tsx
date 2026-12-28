import { useState } from 'react'
import { Slider, Text, View, YStack } from 'thestralui'
import { TEST_IDS } from '../constants/test-ids'

function Axis({ vertical }: { vertical: boolean }) {
  const [value, setValue] = useState([50])
  return (
    <YStack marginLeft={vertical ? 0 : 1400}>
      <Text
        id={
          vertical
            ? TEST_IDS.sliderScrollVerticalValue
            : TEST_IDS.sliderScrollHorizontalValue
        }
      >
        {value[0]}
      </Text>
      <Slider
        id={vertical ? TEST_IDS.sliderScrollVertical : TEST_IDS.sliderScrollHorizontal}
        orientation={vertical ? 'vertical' : 'horizontal'}
        height={vertical ? 200 : 20}
        width={vertical ? 20 : 200}
        min={0}
        max={100}
        step={1}
        value={value}
        onValueChange={setValue}
      >
        <Slider.Track>
          <Slider.TrackActive />
        </Slider.Track>
        <Slider.Thumb
          index={0}
          aria-label={vertical ? 'Vertical value' : 'Horizontal value'}
          circular
          size="xs"
        />
      </Slider>
    </YStack>
  )
}
export function SliderScrollOffsetCase() {
  return (
    <YStack gap="3" padding="4">
      <View height={1200} />
      <Axis vertical />
      <View height={1} width={3000} />
      <Axis vertical={false} />
      <View height={600} />
    </YStack>
  )
}

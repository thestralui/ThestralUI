import { useState } from 'react'
import { Slider, Text, YStack } from 'thestralui'

export const summary = 'Adjust the playback volume in five-point increments.'
export const variants =
  'Use min, max and step to set the range. Add indexed thumbs for a range with two endpoints.'
export const accessibility =
  'Name each thumb and display its unit. Arrow keys adjust the focused thumb by one step.'

export default function Example() {
  const [volume, setVolume] = useState([40])
  return (
    <YStack gap="2" w={200}>
      <Text>Playback volume · {volume[0]}%</Text>
      <Slider value={volume} onValueChange={setVolume} min={0} max={100} step={5}>
        <Slider.Track>
          <Slider.TrackActive />
        </Slider.Track>
        <Slider.Thumb
          index={0}
          aria-label="Playback volume"
          aria-valuetext={`${volume[0]} percent`}
        />
      </Slider>
    </YStack>
  )
}

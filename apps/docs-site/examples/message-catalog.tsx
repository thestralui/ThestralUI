import { MessageProvider, Slider, Text, YStack } from 'thestralui'

export const summary =
  'Give a price-range control domain-specific labels for its two handles.'
export const variants =
  'Override individual catalog entries. Entries that you omit inherit their value from the enclosing provider.'
export const accessibility =
  'Each thumb receives a distinct accessible name from the catalog. Keep its unit and the purpose of each limit clear.'

export default function Example() {
  return (
    <MessageProvider
      messages={{ 'slider.minimum': 'Lowest fare', 'slider.maximum': 'Highest fare' }}
    >
      <YStack gap="2">
        <Text>Fare range in dollars</Text>
        <Slider defaultValue={[25, 75]} min={0} max={100} step={5} w={200}>
          <Slider.Track>
            <Slider.TrackActive />
          </Slider.Track>
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider>
      </YStack>
    </MessageProvider>
  )
}

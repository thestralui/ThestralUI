import { Square, styled, View, YStack } from 'thestralui'

const Container = styled(View, { container: true, group: 'testy' })
const background =
  'red group-hover/testy:rgb(160,32,240) group-press/testy:yellow @max-md:lime @max-md:group-hover/testy:rgb(160,32,240) @max-md:group-press/testy:yellow'
const Sample = styled(View, { width: 48, height: 48, backgroundColor: background })
const PressSample = styled(Sample, {
  backgroundColor:
    'red press:black group-hover/testy:rgb(160,32,240) group-press/testy:yellow @max-md:lime @max-md:group-hover/testy:rgb(160,32,240) @max-md:group-press/testy:yellow',
})

export function GroupProp() {
  return (
    <YStack padding="4" gap="2">
      <Container>
        <PressSample id="styled" />
      </Container>
      {(
        [
          ['unmatched', 1000],
          ['matched', 200],
        ] as const
      ).map(([key, width]) => (
        <Container width={width} key={key}>
          <Sample id={`styled-media-${key}`} />
        </Container>
      ))}
      <View group="testy">
        <Square id="inline" bg="blue" size={48} />
      </View>
    </YStack>
  )
}

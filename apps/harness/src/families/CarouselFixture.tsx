import { Input, Text, YStack } from 'thestralui'
import { Carousel } from 'thestralui/carousel'

const stops = ['Old mill', 'Stone ford', 'Ferry pier']
export function CarouselFixture() {
  return (
    <YStack gap={24}>
      {[false, true].map((native) => {
        const id = native ? 'system' : 'drawn'
        return (
          <Carousel
            key={id}
            testID={'gallery-' + id}
            native={native}
            label={native ? 'Return journey' : 'Riverside walk'}
            items={stops}
            getKey={(stop) => stop}
            getLabel={(stop) => stop}
            renderItem={(stop, index) => (
              <YStack padding={14} gap={10} borderRadius={12} backgroundColor="color/8">
                <Text fontWeight="bold">{stop}</Text>
                {index === 0 && (
                  <Input
                    native={native}
                    testID={'notes-' + id}
                    aria-label="Notes"
                    placeholder="Add a note"
                  />
                )}
              </YStack>
            )}
          />
        )
      })}
    </YStack>
  )
}

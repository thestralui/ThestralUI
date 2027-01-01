import { useState } from 'react'
import { Button, Paragraph, Skeleton, YStack } from 'thestralui'

export const summary = 'Reserve space for a summary while the article loads.'
export const variants =
  'Use a rectangle for an image, a circle for an avatar or multiple text lines for a paragraph.'
export const accessibility =
  'A single named progress indicator conveys the loading state and respects reduced motion.'

export default function SkeletonDemo() {
  const [loading, setLoading] = useState(true)

  return (
    <YStack w="100%" maxW={360} gap="4">
      {loading ? (
        <Skeleton shape="text" lines={3} size="4" aria-label="Loading article summary" />
      ) : (
        <Paragraph>
          At low tide, a footpath connects the island to the mainland. Walkers can cross
          the bay before the water returns.
        </Paragraph>
      )}
      <Button self="flex-start" onPress={() => setLoading(!loading)}>
        {loading ? 'Show summary' : 'Show placeholder'}
      </Button>
    </YStack>
  )
}

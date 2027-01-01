import { useId, useState } from 'react'
import { Button, Empty, Text, YStack } from 'thestralui'

export const summary = 'Explain why a search returned no matching trails.'
export const variants = 'Offer a clear next step, such as removing the distance filter.'
export const accessibility =
  'The heading names the group. The decorative icon stays out of the reading order.'

export default function EmptyExample() {
  const titleId = useId()
  const [filtered, setFiltered] = useState(true)

  if (!filtered) {
    return (
      <YStack gap="3" items="center">
        <Text>Cedar Loop · 4 km</Text>
        <Button onPress={() => setFiltered(true)}>Apply distance filter</Button>
      </YStack>
    )
  }

  return (
    <Empty aria-labelledby={titleId}>
      <Empty.Icon>
        <Text fontSize="xl">⌕</Text>
      </Empty.Icon>
      <Empty.Title id={titleId}>No matching trails</Empty.Title>
      <Empty.Description>
        Clear the distance filter to see every trail in this guide.
      </Empty.Description>
      <Empty.Actions>
        <Button onPress={() => setFiltered(false)}>Clear filter</Button>
      </Empty.Actions>
    </Empty>
  )
}

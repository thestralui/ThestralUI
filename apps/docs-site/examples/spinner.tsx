import { Spinner, Text, XStack } from 'thestralui'

export const summary = 'Show an indeterminate loading state while fetching an index.'
export const variants =
  'Use small or large for the spinner diameter and color to match its surrounding theme.'
export const accessibility =
  'Name the progress indicator and include visible loading text. The web spinner respects the reduced-motion preference.'

export default function Example() {
  return (
    <XStack items="center" gap="2">
      <Spinner size="small" color="color" aria-label="Loading the index" />
      <Text>Loading the index…</Text>
    </XStack>
  )
}

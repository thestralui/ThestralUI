import { Square, Theme, YStack } from 'thestralui'

const program =
  'rgb(255, 0, 0) hover:rgb(0, 255, 0) dark:rgb(128, 128, 128) dark:hover:rgb(0, 0, 255)'

export function ProgramCascadeCase() {
  return (
    <YStack gap="2" padding="3">
      {(['light', 'dark'] as const).map((scheme) => (
        <Theme key={scheme} name={scheme}>
          <Square size={48} testID={`chain-${scheme}`} bg={program} />
        </Theme>
      ))}
      <Square
        size={48}
        testID="base-then-media"
        bg="rgb(128, 0, 0) max-sm:rgb(0, 128, 0)"
      />
    </YStack>
  )
}

import { styled, Text, YStack } from 'thestralui'

const Label = styled(Text, {
  variants: {
    tone: {
      primary: { color: 'blue group-press:red' },
      secondary: { color: 'green group-press:yellow' },
      named: { color: 'blue group-press/testgroup:red' },
    },
  } as const,
})
const Direct = styled(Text, { color: 'blue group-press:red' })
export function GroupPressInVariant() {
  return (
    <YStack gap="2" padding="3">
      {(['primary', 'secondary', 'named'] as const).map((tone) => (
        <YStack
          key={tone}
          padding="3"
          bg="white"
          id={`test-${tone === 'primary' ? 'unnamed' : tone}-group`}
          group={tone === 'named' ? 'testgroup' : true}
        >
          <Label id={`test-variant-${tone}`} tone={tone}>
            {tone}
          </Label>
        </YStack>
      ))}
      <YStack group id="test-root-group" bg="white" padding="3">
        <Direct id="test-root-press">Direct</Direct>
      </YStack>
    </YStack>
  )
}

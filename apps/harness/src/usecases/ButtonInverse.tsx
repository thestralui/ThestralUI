import { Button, Theme, XStack, YStack } from 'thestralui'

export function ButtonInverse() {
  return (
    <YStack aria-label="Inverse button comparison" gap="2">
      <XStack gap="1">
        <Button>Default workspace</Button>
        <Button id="inverse" theme="inverse">
          Default workspace inverse
        </Button>
      </XStack>
      <XStack gap="1">
        <Theme name="blue">
          <Button>Blue workspace</Button>
          <Button id="blue-inverse" theme="inverse">
            Blue workspace inverse
          </Button>
        </Theme>
      </XStack>
      <XStack gap="1">
        <Theme name="red">
          <Button>Red workspace</Button>
          <Button id="red-inverse" theme="inverse">
            Red workspace inverse
          </Button>
        </Theme>
      </XStack>
    </YStack>
  )
}

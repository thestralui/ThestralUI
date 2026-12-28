import { Check, ChevronRight } from '@thestralui/local-icons'
import { Button, Theme, XGroup, XStack, YStack } from 'thestralui'

export function ButtonFixture() {
  return (
    <YStack gap="3" items="center">
      <Button>Default size</Button>
      <Button icon={Check} size="xl">
        Leading icon
      </Button>
      <XStack gap="2">
        <Button variant="outlined" size="sm">
          Outlined
        </Button>
        <Button theme="accent" size="sm" iconAfter={ChevronRight}>
          Trailing icon
        </Button>
      </XStack>
      <Theme name="brand">
        <Button size="sm">
          <Button.Icon size={14}>
            <Check />
          </Button.Icon>
          <Button.Text size={true}>Composed icon</Button.Text>
        </Button>
      </Theme>
      <XGroup>
        <XGroup.Item>
          <Button disabled size="xs">
            Disabled
          </Button>
        </XGroup.Item>
        <XGroup.Item>
          <Button size="xs">Compact</Button>
        </XGroup.Item>
      </XGroup>
    </YStack>
  )
}

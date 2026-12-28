import { Button, Group, ListItem, XGroup, YGroup, YStack } from 'thestralui'

export function GroupFixture() {
  return (
    <YStack gap="3">
      <Group orientation="horizontal">
        <Group.Item>
          <Button>First item</Button>
        </Group.Item>
        <Group.Item>
          <Button>Last item</Button>
        </Group.Item>
      </Group>
      <XGroup>
        <XGroup.Item>
          <Button size="sm">Left</Button>
        </XGroup.Item>
        <XGroup.Item>
          <Button size="lg">Right</Button>
        </XGroup.Item>
      </XGroup>
      <YGroup role="list">
        <YGroup.Item>
          <ListItem title="First entry" />
        </YGroup.Item>
        <YGroup.Item>
          <ListItem title="Second entry" subTitle="Item details" />
        </YGroup.Item>
      </YGroup>
    </YStack>
  )
}

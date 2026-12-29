import { ToggleGroupItem } from 'thestralui/toggle-group'
import { Text, ToggleGroup, XGroup, YGroup, YStack } from 'thestralui'

export function ToggleGroupFixture() {
  return (
    <YStack gap="3">
      {(['horizontal', 'vertical'] as const).map((orientation) => {
        const Group = orientation === 'horizontal' ? XGroup : YGroup
        return (
          <YStack key={orientation} gap="2">
            <ToggleGroup
              type="single"
              disableDeactivation
              orientation={orientation}
              aria-label={orientation + ' alignment'}
            >
              <Group>
                {['Left', 'Center', 'Right'].map((position) => (
                  <Group.Item key={position}>
                    <ToggleGroupItem value={position} aria-label={position + ' aligned'}>
                      <Text>{position}</Text>
                    </ToggleGroupItem>
                  </Group.Item>
                ))}
              </Group>
            </ToggleGroup>
            <ToggleGroup
              type="multiple"
              orientation={orientation}
              aria-label={orientation + ' flags'}
            >
              <Group>
                {['Pin', 'Watch'].map((position) => (
                  <Group.Item key={position}>
                    <ToggleGroupItem value={position} aria-label={position}>
                      <Text>{position}</Text>
                    </ToggleGroupItem>
                  </Group.Item>
                ))}
              </Group>
            </ToggleGroup>
          </YStack>
        )
      })}
    </YStack>
  )
}

import { useCallback, useState } from 'react'
import { SizableText, Tabs, Text, YStack, type TabLayout } from 'thestralui'

export function TabsOnInteraction() {
  const [event, save] = useState<{ kind: string; box: TabLayout | null }>({
    kind: 'none',
    box: null,
  })
  const measure = useCallback(
    (kind: string, box: TabLayout | null) =>
      save((previous) =>
        previous.kind === kind && previous.box === box ? previous : { kind, box }
      ),
    []
  )
  return (
    <YStack gap="3" padding="4" paddingTop="8">
      <Tabs
        testID="tabs-root"
        width={350}
        size="md"
        flexDirection="column"
        orientation="horizontal"
        defaultValue="tab1"
      >
        <Tabs.List>
          <Tabs.Tab value="tab1" testID="tabs-tab1" flex={1} onInteraction={measure}>
            {'Tab '}
            {1}
          </Tabs.Tab>
          <Tabs.Tab value="tab2" testID="tabs-tab2" flex={1} onInteraction={measure}>
            <SizableText>Tab 2</SizableText>
          </Tabs.Tab>
        </Tabs.List>
        {[1, 2].map((n) => (
          <Tabs.Content key={n} value={'tab' + n} padding="3">
            <Text testID={'tabs-content-tab' + n}>Content {n}</Text>
          </Tabs.Content>
        ))}
      </Tabs>
      <YStack testID="tabs-layout-info" gap="2">
        <Text testID="tabs-interaction-type">interaction: {event.kind}</Text>
        <Text testID="tabs-layout-width">width: {event.box?.width ?? 'null'}</Text>
        <Text testID="tabs-layout-height">height: {event.box?.height ?? 'null'}</Text>
        <Text testID="tabs-layout-has-value">
          hasLayout: {String(event.box !== null)}
        </Text>
      </YStack>
    </YStack>
  )
}

import { Button, Separator, Tabs, Text, YStack, style } from 'thestralui'
import { useState } from 'react'
import { Tabs as TabsBehavior } from 'thestralui/unstyled'
const selectedTab = style({ backgroundColor: 'color-3' })
export function TabsFixture() {
  const [vertical, setVertical] = useState(false)
  const Root = vertical ? TabsBehavior : Tabs
  return (
    <YStack gap="3">
      <Button onPress={() => setVertical(!vertical)}>
        {vertical ? 'Horizontal' : 'Vertical'}
      </Button>
      <Root defaultValue="Profile" orientation={vertical ? 'vertical' : 'horizontal'}>
        <Tabs.List aria-label="Settings sections">
          <Tabs.Tab
            testID="settings-tab-Profile"
            value="Profile"
            activeStyle={selectedTab}
          >
            Profile
          </Tabs.Tab>
          <Tabs.Tab
            testID="settings-tab-Connections"
            value="Connections"
            activeStyle={selectedTab}
          >
            Connections
          </Tabs.Tab>
          <Tabs.Tab
            testID="settings-tab-Notifications"
            value="Notifications"
            activeStyle={selectedTab}
          >
            Notifications
          </Tabs.Tab>
        </Tabs.List>
        <Separator vertical={vertical} />
        <Tabs.Content p="2" value="Profile">
          <Text testID="settings-content-Profile">Profile</Text>
        </Tabs.Content>
        <Tabs.Content p="2" value="Connections">
          <Text testID="settings-content-Connections">Connections</Text>
        </Tabs.Content>
        <Tabs.Content p="2" value="Notifications">
          <Text testID="settings-content-Notifications">Notifications</Text>
        </Tabs.Content>
      </Root>
    </YStack>
  )
}

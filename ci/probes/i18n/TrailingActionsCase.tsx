import { useState } from 'react'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import {
  Button,
  Card,
  ListItem,
  Select,
  Tabs,
  Text,
  Toast,
  ToggleGroup,
  YStack,
  toast,
} from 'thestralui'

export const title = 'Review the trip plan with your team'
export const subtitle = 'See every place on the map'
export const region = 'The bay and the hills near the old port'

export default function TrailingActionsCase() {
  const [result, setResult] = useState('')
  const [centerToast, setCenterToast] = useState(false)
  return (
    <YStack gap="2">
      <ListItem
        testID="trip"
        title={title}
        subTitle={subtitle}
        iconAfter={() => <Button onPress={() => setResult('Edited')}>Edit</Button>}
      />
      <ListItem testID="composed">
        <ListItem.Text>Read the trip plan with the group</ListItem.Text>
        <Text>More</Text>
      </ListItem>
      <Card>
        <Card.Header testID="header">
          <Text>{title}</Text>
          <Button onPress={() => setResult('Reviewed')}>Review</Button>
        </Card.Header>
        <Card.Footer testID="footer">
          <Button onPress={() => setResult('Draft saved')}>Keep draft</Button>
          <Button onPress={() => setResult('Sent')}>Send plan</Button>
        </Card.Footer>
      </Card>
      <Tabs defaultValue="Trip plan">
        <Tabs.List testID="tabs">
          {['Trip plan', 'Saved', 'Nearby'].map((label) => (
            <Tabs.Tab key={label} value={label}>
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs>
      <ToggleGroup
        type="multiple"
        orientation="horizontal"
        flexDirection="row"
        testID="toggles"
      >
        {['Bus routes', 'Bike paths'].map((label) => (
          <ToggleGroup.Item key={label} value={label}>
            <Text>{label}</Text>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup>
      <Select defaultValue="bay">
        <Select.Trigger testID="trigger">
          <Select.Value testID="value" />
          <Select.Icon testID="chevron" />
        </Select.Trigger>
        <Select.Content>
          <Select.Viewport>
            <Select.Item value="bay" testID="option">
              <Select.ItemText>{region}</Select.ItemText>
              <Select.ItemIndicator testID="selected" />
            </Select.Item>
            <Select.Item value="lake">
              <Select.ItemText>The lake</Select.ItemText>
            </Select.Item>
          </Select.Viewport>
        </Select.Content>
      </Select>
      <Menu>
        <Menu.TriggerGroup>
          {['Edit plan', 'View map'].map((label) => (
            <Menu.Trigger key={label} asChild>
              <Button>{label}</Button>
            </Menu.Trigger>
          ))}
        </Menu.TriggerGroup>
      </Menu>
      <Button onPress={() => setCenterToast(true)}>Center notifications</Button>
      <Toast
        closeButton
        duration={Infinity}
        position={centerToast ? 'top-center' : undefined}
      >
        <Button
          onPress={() =>
            toast('Trip saved', {
              cancel: { label: 'Keep my draft', onClick: () => setResult('Kept') },
              action: { label: 'Send the trip plan', onClick: () => setResult('Shared') },
            })
          }
        >
          Show toast
        </Button>
        <Toast.Viewport portalToRoot={false}>
          <Toast.List />
        </Toast.Viewport>
      </Toast>
      <Text testID="result">{result}</Text>
    </YStack>
  )
}

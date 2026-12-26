import {
  Accordion,
  Button,
  Card,
  Collapsible,
  GlassButton,
  Progress,
  Tabs,
  Text,
  XGroup,
  YStack,
} from 'thestralui'

const description =
  'Änderungen der Benachrichtigungseinstellungen für alle Teammitglieder speichern'

export function NarrowControlLabels() {
  return (
    <YStack width={80} testID="narrow-controls">
      <Button testID="localized">{description}</Button>
      <GlassButton testID="glass" size="xl" title="Save the changes to this record" />
      <Collapsible>
        <Collapsible.Trigger testID="disclosure">
          <Text>{description}</Text>
        </Collapsible.Trigger>
      </Collapsible>
      <Collapsible>
        <Collapsible.Trigger testID="disclosure-plain">
          Benachrichtigungseinstellungen
        </Collapsible.Trigger>
      </Collapsible>
      <Accordion type="single">
        <Accordion.Item value="details">
          <Accordion.Header>
            <Accordion.Trigger testID="heading">
              <Text>Save</Text>
            </Accordion.Trigger>
          </Accordion.Header>
        </Accordion.Item>
      </Accordion>
      <Card>
        <Card.Footer size="xl" testID="footer">
          <Text>Details</Text>
        </Card.Footer>
      </Card>
      <Tabs defaultValue="one">
        <Tabs.List testID="tabs" aria-label="Settings">
          <Tabs.Tab value="one">Save</Tabs.Tab>
          <Tabs.Tab value="two">Details</Tabs.Tab>
        </Tabs.List>
        <Tabs.Content value="one">
          <Text>Save</Text>
        </Tabs.Content>
        <Tabs.Content value="two">
          <Text>Details</Text>
        </Tabs.Content>
      </Tabs>
      <XGroup testID="actions">
        <XGroup.Item forcePlacement="first">
          <Button>Save</Button>
        </XGroup.Item>
        <XGroup.Item>
          <Button>Details</Button>
        </XGroup.Item>
      </XGroup>
      <Progress testID="track" aria-label="Upload" value={50}>
        <Progress.Indicator />
      </Progress>
    </YStack>
  )
}

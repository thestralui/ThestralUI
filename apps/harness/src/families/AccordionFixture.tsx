import { Accordion, Text } from 'thestralui'

export function AccordionFixture() {
  return (
    <Accordion type="single" collapsible width="90%" maxWidth={480}>
      <Accordion.Item value="details">
        <Accordion.Header>
          <Accordion.Trigger>
            <Text>Inspection details</Text>
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content>
          <Text>
            Panel contents are visible. Review notes on inflammation and circulation.
          </Text>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  )
}

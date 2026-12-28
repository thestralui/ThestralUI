import { Accordion, Text } from 'thestralui'

export const summary = 'Open one section of a field checklist at a time.'
export const variants =
  'Use single with collapsible for optional expansion, or multiple to keep several sections open.'
export const accessibility =
  'Wrap each trigger in Accordion.Header and give it a name that identifies the panel.'

export default function Example() {
  return (
    <Accordion type="single" collapsible defaultValue="packing">
      <Accordion.Item value="packing">
        <Accordion.Header>
          <Accordion.Trigger>
            <Text>Packing list</Text>
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content>
          <Text>Carry a map, drinking water and a spare light.</Text>
        </Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value="meeting">
        <Accordion.Header>
          <Accordion.Trigger>
            <Text>Meeting point</Text>
          </Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content>
          <Text>Meet at the ranger station at 7 am.</Text>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  )
}

import { AccordionTrigger, AccordionContent } from 'thestralui/accordion'
import { Accordion, Text } from 'thestralui'

export function AccordionFixture() {
  return (
    <Accordion type="single" collapsible width="90%" maxWidth={480}>
      <Accordion.Item value="details">
        <Accordion.Header>
          <AccordionTrigger>
            <Text>Inspection details</Text>
          </AccordionTrigger>
        </Accordion.Header>
        <AccordionContent>
          <Text>
            Panel contents are visible. Review notes on inflammation and circulation.
          </Text>
        </AccordionContent>
      </Accordion.Item>
    </Accordion>
  )
}

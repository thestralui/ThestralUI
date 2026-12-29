import { Accordion as PackageAccordion } from '@thestralui/ui/components/data-display/accordion/index'
import { Accordion as UiAccordion } from 'thestralui/unstyled'
import { Text } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  { label: 'Package', Accordion: PackageAccordion },
  { label: 'UI', Accordion: UiAccordion },
]

export function AccordionDemoFixture() {
  return (
    <DemoVariants title="Plan a museum visit" variants={variants}>
      {({ Accordion }) => (
        <Accordion type="single" defaultValue="hours" collapsible gap="2">
          {[
            ['hours', 'Opening hours', 'Open daily from 10 am to 5 pm.'],
            ['travel', 'Getting here', 'Take the green line to Park Street.'],
          ].map(([id, title, detail]) => (
            <Accordion.Item key={id} value={id}>
              <Accordion.Header>
                <Accordion.Trigger p="3" bg="color-3">
                  <Text fontWeight="600">{title}</Text>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content p="3">
                <Text>{detail}</Text>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion>
      )}
    </DemoVariants>
  )
}

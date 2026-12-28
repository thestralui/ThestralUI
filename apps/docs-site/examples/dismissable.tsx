import { Button, Popover, Text } from 'thestralui'

export const summary =
  'Dismiss an open route note. Popover.Content installs the dismissable layer on the web.'
export const variants =
  'Use the normal outside-press behavior or handle onPointerDownOutside when a particular interaction should leave the layer open.'
export const accessibility =
  'Offer a named close button alongside Escape and outside-click dismissal.'

export default function Example() {
  return (
    <Popover placement="top">
      <Popover.Trigger asChild>
        <Button>Map legend</Button>
      </Popover.Trigger>
      <Popover.Content aria-label="Map legend" gap={8}>
        <Text>A dashed route is a seasonal path.</Text>
        <Popover.Close asChild>
          <Button variant="quiet">Close legend</Button>
        </Popover.Close>
      </Popover.Content>
    </Popover>
  )
}

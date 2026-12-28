import { Card, H3, Text } from 'thestralui'

export const summary = 'Group a route name and its trail details in one panel.'
export const variants =
  'The size variant sets the frame radius and spacing for Card.Header and Card.Footer.'
export const accessibility =
  'Use a heading inside the card so readers can navigate to the route by name.'

export default function Example() {
  return (
    <Card size="md" borderWidth={1} borderColor="border-color" maxW={340}>
      <Card.Header>
        <H3>Cedar loop</H3>
        <Text>Woodland trail · 5.2 km</Text>
      </Card.Header>
      <Card.Footer>
        <Text>Next survey: Friday</Text>
      </Card.Footer>
    </Card>
  )
}

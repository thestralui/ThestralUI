import { Steps } from 'thestralui/steps'
import { YStack } from 'thestralui'

const stages = [
  { id: 'paid', title: 'Order placed', detail: 'Payment confirmed' },
  { id: 'sent', title: 'Dispatched', detail: 'Collected by the courier' },
  { id: 'arrived', title: 'Delivered', detail: 'Reception desk' },
]
export function StepsFixture() {
  return (
    <YStack gap={20}>
      <Steps testID="order" native={false} label="Order" entries={stages} completed={1} />
      <Steps
        testID="delivery"
        native
        orientation="horizontal"
        label="Delivery"
        entries={stages.slice(1)}
        completed={0}
      />
    </YStack>
  )
}

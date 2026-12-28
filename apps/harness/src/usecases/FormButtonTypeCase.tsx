import { useState } from 'react'
import { Button, Form, Input, Text, YStack } from 'thestralui'

export function FormButtonTypeCase() {
  const [submissions, addSubmission] = useState(0)
  const [clicks, addClick] = useState(0)
  return (
    <YStack padding="3" gap="3">
      <Form onSubmit={() => addSubmission((count) => count + 1)}>
        <Input testID="form-input" aria-label="Record" />
        <Button testID="regular-button" onPress={() => addClick((count) => count + 1)}>
          Check record
        </Button>
        <Form.Trigger testID="submit-button">Send record</Form.Trigger>
      </Form>
      <Text testID="button-status">
        {clicks > 0 ? 'button-clicked' : 'button-not-clicked'}
      </Text>
      <Text testID="submit-status">
        {submissions > 0 ? 'submitted' : 'not-submitted'}
      </Text>
    </YStack>
  )
}

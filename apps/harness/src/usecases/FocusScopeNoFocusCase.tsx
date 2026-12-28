import { FocusScope } from '@thestralui/focus-scope'
import { useState } from 'react'
import { Button, Input, YStack } from 'thestralui'

export function FocusScopeNoFocusCase() {
  const [blocked, setBlocked] = useState(
    () => new URLSearchParams(window.location.search).get('noFocus') === 'true'
  )
  return (
    <YStack gap="3" padding="4">
      <Button
        testID="toggle-no-focus"
        onPress={() => setBlocked((previous) => !previous)}
      >
        {`noFocus: ${blocked ? 'on' : 'off'}`}
      </Button>
      <Input testID="outside-input" aria-label="Outside scope" />
      <FocusScope noFocus={blocked}>
        <YStack testID="scope-content" gap="2">
          <Input testID="inside-input" aria-label="Inside scope" />
          <Button testID="inside-button">Inside action</Button>
        </YStack>
      </FocusScope>
      <Button testID="outside-button">Outside action</Button>
    </YStack>
  )
}

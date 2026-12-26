import { FocusGuards, Root } from '@thestralui/focus-guard'
import { FocusScope } from '@thestralui/focus-scope'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'

export function FocusGuardDemoFixture() {
  const [confirming, confirm] = useState(false)
  const [saved, save] = useState(false)
  return (
    <Root>
      <YStack gap="3" p="4">
        <Button onPress={() => confirm(true)}>Close editor</Button>
        {confirming && (
          <FocusGuards>
            <FocusScope trapped loop>
              <YStack gap="2">
                <Text>Keep your edits?</Text>
                <Button
                  onPress={() => {
                    save(true)
                    confirm(false)
                  }}
                >
                  Save edits
                </Button>
                <Button onPress={() => confirm(false)}>Continue editing</Button>
              </YStack>
            </FocusScope>
          </FocusGuards>
        )}
        {saved && <Text>Edits saved</Text>}
      </YStack>
    </Root>
  )
}

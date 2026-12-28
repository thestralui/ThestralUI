import {
  FocusScope,
  FocusScopeController,
  FocusScopeControllerProvider,
} from '@thestralui/focus-scope'
import { useState } from 'react'
import { Button, Input, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

export function FocusScopeDemoFixture() {
  const [editing, edit] = useState(false)
  const [name, setName] = useState('Garden plans')
  return (
    <DemoVariants
      title="Rename a project"
      variants={[
        { label: 'Controller', Controller: FocusScopeController },
        { label: 'Provider', Controller: FocusScopeControllerProvider },
      ]}
    >
      {({ Controller }) =>
        editing ? (
          <Controller scope={undefined} loop trapped>
            <FocusScope>
              <YStack gap="2">
                <Input aria-label="Project name" value={name} onChangeText={setName} />
                <Button onPress={() => edit(false)}>Done editing</Button>
              </YStack>
            </FocusScope>
          </Controller>
        ) : (
          <>
            <Text>{name}</Text>
            <Button onPress={() => edit(true)}>Rename project</Button>
          </>
        )
      }
    </DemoVariants>
  )
}

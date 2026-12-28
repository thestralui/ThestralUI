import { useKeyboardVisible } from '@thestralui/use-keyboard-visible'
import { useRef, useState, type ComponentRef } from 'react'
import {
  Button,
  Input,
  KeyboardAvoidingView,
  ScrollView,
  Text,
  TextArea,
} from 'thestralui'

export function KeyboardAvoidingViewCase() {
  const keyboardOpen = useKeyboardVisible()
  const [saved, setSaved] = useState(0)
  const pin = useRef<ComponentRef<typeof Input>>(null)
  const description = useRef<ComponentRef<typeof TextArea>>(null)

  return (
    <KeyboardAvoidingView flex={1} padding="4" gap="3">
      <ScrollView
        flex={1}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', gap: '3' }}
      >
        <Input
          ref={pin}
          testID="keyboard-pin"
          aria-label="PIN"
          placeholder="PIN"
          inputMode="numeric"
          maxLength={4}
        />
        <TextArea
          ref={description}
          testID="keyboard-description"
          aria-label="Job description"
          placeholder="Job description"
          rows={3}
        />
      </ScrollView>
      <Text>{keyboardOpen ? 'Keyboard open' : 'Keyboard closed'}</Text>
      <Text>{`Saved ${saved}`}</Text>
      <Button
        testID="keyboard-save"
        onPress={() => {
          setSaved((count) => count + 1)
          pin.current?.blur()
          description.current?.blur()
        }}
      >
        Save
      </Button>
    </KeyboardAvoidingView>
  )
}

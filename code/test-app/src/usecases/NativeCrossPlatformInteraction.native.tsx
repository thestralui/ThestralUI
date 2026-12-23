import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { BackHandler, Pressable, TextInput } from 'react-native'
import { Button, Dialog, Text, YStack } from 'thestralui'

export function NativeCrossPlatformInteraction() {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState(false)
  const input = useRef<ComponentRef<typeof TextInput>>(null)
  useEffect(() => {
    if (!open) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false)
      return true
    })
    return () => back.remove()
  }, [open])
  return (
    <YStack flex={1} padding="5" gap="4" justify="center">
      <Button asChild="except-style">
        <Pressable
          testID="native-cross-platform-ripple"
          style={{ width: 160, height: 48, backgroundColor: '#eeeeee' }}
          android_ripple={{ color: '#2266cc', borderless: false }}
          onPress={() => {}}
        >
          <Text>Ripple target</Text>
        </Pressable>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <Button testID="native-cross-platform-open-draft">Edit draft</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content padding="4" gap="3">
            <Dialog.Title>Edit draft</Dialog.Title>
            <Dialog.Description>Enter a workspace name.</Dialog.Description>
            <TextInput
              ref={input}
              testID="native-cross-platform-draft"
              accessibilityLabel="Workspace name"
              value={draft}
              onChangeText={setDraft}
            />
            {error && <Text>A workspace name is required.</Text>}
            <Button
              testID="native-cross-platform-review"
              onPress={() => {
                if (!draft.trim()) {
                  setError(true)
                  input.current?.focus()
                }
              }}
            >
              Review
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}

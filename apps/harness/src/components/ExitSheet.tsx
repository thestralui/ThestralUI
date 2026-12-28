import { Adapt, Sheet } from 'thestralui'
import { useEffect, useState } from 'react'

type WindowHook = '__popoverSetOpen' | '__selectSetOpen'
declare global {
  interface Window {
    __popoverSetOpen?: (open: boolean) => void
    __selectSetOpen?: (open: boolean) => void
  }
}

export function useExitProbe(hook: WindowHook) {
  const [open, change] = useState(false)
  useEffect(() => {
    window[hook] = change
    return () => {
      delete window[hook]
    }
  }, [hook])
  return [open, change] as const
}
export function ExitSheet({ dismiss }: { dismiss: () => void }) {
  return (
    <Sheet
      modal
      transition="medium"
      snapPointsMode="fit"
      zIndex={250000}
      dismissOnSnapToBottom
    >
      <Sheet.Overlay onPress={dismiss} bg="shadow-6" opacity="enter:0 exit:0" />
      <Sheet.Handle bg="color-5" />
      <Sheet.Container testID="sheet-frame" gap="4" p="4">
        <Sheet.Background
          bg="background"
          borderRadius="6"
          borderBottomLeftRadius={0}
          borderBottomRightRadius={0}
        />
        <Sheet.ScrollView>
          <Adapt.Contents />
        </Sheet.ScrollView>
      </Sheet.Container>
    </Sheet>
  )
}

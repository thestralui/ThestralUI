import { useState } from 'react'
import { Paragraph, YStack } from 'thestralui'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'

function SurfaceContents({ done }: { done: () => void }) {
  return (
    <YStack gap="2">
      <Paragraph testID="sheet-skin-title">Public behavior, copied aesthetics</Paragraph>
      <Paragraph>Panel with inset scroll content</Paragraph>
      <Button testID="sheet-skin-close" onPress={done}>
        Done
      </Button>
    </YStack>
  )
}

export function SheetSkin() {
  const [visible, setVisible] = useState(false)
  return (
    <YStack padding="3">
      <Button testID="sheet-skin-open" onPress={() => setVisible(true)}>
        Inspect surface
      </Button>
      <Sheet.Root
        open={visible}
        onOpenChange={setVisible}
        transition="quick"
        snapPoints={[70]}
        modal
        dismissOnOverlayPress
      >
        <Sheet.Handle testID="sheet-skin-handle" />
        <Sheet.Overlay testID="sheet-skin-overlay" />
        <Sheet.Container testID="sheet-skin-container">
          <Sheet.Background testID="sheet-skin-background" />
          <Sheet.ScrollView testID="sheet-skin-scroll-view">
            <SurfaceContents done={() => setVisible(false)} />
          </Sheet.ScrollView>
        </Sheet.Container>
      </Sheet.Root>
    </YStack>
  )
}

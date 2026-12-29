import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { Menu as UIMenu } from 'thestralui/unstyled'
import { useState } from 'react'
import { Platform, Pressable } from 'thestralui/react-native-web'
import { Button, Menu as BundleMenu } from 'thestralui'
import { DemoVariants } from './DemoVariants'
import { RecordMenuItems, TouchRecordActions } from './RecordMenuItems'

export function MenuDemoFixture() {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  return (
    <DemoVariants
      title="Manage a record"
      variants={[
        { label: 'Package', Actions: Menu },
        { label: 'UI', Actions: UIMenu },
        { label: 'Bundle', Actions: BundleMenu },
      ]}
    >
      {({ Actions }) => (
        <Actions native={false} open={open} onOpenChange={setOpen}>
          {Platform.OS === 'web' ? (
            <Actions.Trigger asChild>
              <Button>Record actions</Button>
            </Actions.Trigger>
          ) : (
            // Let the native press target handle touches and use the trigger as the menu anchor.
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Record actions"
              accessibilityState={{ expanded: open }}
              onPress={() => setOpen(true)}
            >
              <Actions.Trigger asChild pointerEvents="none">
                <Button accessible={false} pointerEvents="none">
                  {pinned ? 'Record actions · Pinned' : 'Record actions'}
                </Button>
              </Actions.Trigger>
            </Pressable>
          )}
          <Actions.Portal>
            <Actions.Content bg="background" p="3">
              <Actions.ScrollView>
                {Platform.OS === 'web' ? (
                  <RecordMenuItems />
                ) : (
                  <TouchRecordActions
                    pinned={pinned}
                    onPinChange={setPinned}
                    onClose={() => setOpen(false)}
                  />
                )}
              </Actions.ScrollView>
            </Actions.Content>
          </Actions.Portal>
        </Actions>
      )}
    </DemoVariants>
  )
}

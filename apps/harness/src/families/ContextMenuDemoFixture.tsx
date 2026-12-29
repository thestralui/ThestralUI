import { ContextMenu } from '@thestralui/ui/components/overlays/menu/context-menu'
import { ContextMenu as UIContextMenu } from 'thestralui/unstyled'
import { useState } from 'react'
import { Platform } from 'thestralui/react-native-web'
import { ContextMenu as BundleContextMenu, Text } from 'thestralui'
import { DemoVariants } from './DemoVariants'
import { RecordMenuItems, TouchRecordActions } from './RecordMenuItems'

export function ContextMenuDemoFixture() {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  return (
    <DemoVariants
      title="Right-click or hold a record"
      variants={[
        { label: 'Package', Actions: ContextMenu },
        { label: 'UI', Actions: UIContextMenu },
        { label: 'Bundle', Actions: BundleContextMenu },
      ]}
    >
      {({ Actions }) => (
        <Actions native={false} open={open} onOpenChange={setOpen}>
          <Actions.Trigger bg="color-3" padding="4">
            <Text>{pinned ? 'June field notes · Pinned' : 'June field notes'}</Text>
          </Actions.Trigger>
          <Actions.Portal>
            <Actions.Content bg="background" p="3">
              <Actions.Preview>
                <Text>River survey</Text>
              </Actions.Preview>
              {Platform.OS === 'web' ? (
                <RecordMenuItems context />
              ) : (
                <TouchRecordActions
                  pinned={pinned}
                  onPinChange={setPinned}
                  onClose={() => setOpen(false)}
                />
              )}
            </Actions.Content>
          </Actions.Portal>
        </Actions>
      )}
    </DemoVariants>
  )
}

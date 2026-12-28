import { Button, Dialog, Popover, Text, YStack } from 'thestralui'

function OpenPopover({ id, depth }: { id: string; depth?: number }) {
  return (
    <Popover open allowFlip>
      <Popover.Trigger asChild>
        <Button>Inspect layer</Button>
      </Popover.Trigger>
      <Popover.Content id={id} zIndex={depth} padding="3">
        <Popover.Arrow />
        <Text>{id}</Text>
      </Popover.Content>
    </Popover>
  )
}

function LayerPair({ pinned }: { pinned: boolean }) {
  return (
    <>
      <OpenPopover
        id={pinned ? 'hardcoded-popover' : 'bottom-popover'}
        depth={pinned ? 200000 : undefined}
      />
      <Dialog open modal>
        <Dialog.Portal zIndex={pinned ? 300000 : undefined}>
          <Dialog.Content
            id={pinned ? 'hardcoded-dialog' : 'middle-dialog'}
            padding="4"
            width={320}
          >
            <Dialog.Title>
              {pinned ? 'Explicit stacking' : 'Inherited stacking'}
            </Dialog.Title>
            <Dialog.Description>
              The child popover inherits this dialog’s layer.
            </Dialog.Description>
            <OpenPopover id={pinned ? 'above-hardcoded-dialog' : 'top-popover'} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  )
}

export function StackZIndex() {
  return (
    <YStack gap="3">
      <LayerPair pinned />
      <LayerPair pinned={false} />
    </YStack>
  )
}

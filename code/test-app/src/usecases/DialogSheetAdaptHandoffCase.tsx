import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { Adapt, Button, Dialog, Paragraph, Sheet, XStack, YStack } from 'thestralui'

type Controls = {
  setOpen: Dispatch<SetStateAction<boolean>>
  setAdapted: Dispatch<SetStateAction<boolean>>
  setRevision: Dispatch<SetStateAction<number>>
}

const host = globalThis as typeof globalThis & {
  __dialogAdaptHandoff?: Controls
  __dialogAdaptSheetAnim?: { open: boolean; t: number }[]
}
let nextInstance = 0

function Inspection({ revision, controls }: { revision: number; controls: Controls }) {
  const [instance] = useState(() => ++nextInstance)
  const { setOpen, setAdapted, setRevision } = controls
  return (
    <YStack testID="dialog-adapt-content" gap="3">
      <Dialog.Title testID="dialog-adapt-title">Adapted record</Dialog.Title>
      <Dialog.Description testID="dialog-adapt-description">
        The record tracks its mount and updates across surfaces.
      </Dialog.Description>
      <Paragraph testID="dialog-adapt-instance">instance: {instance}</Paragraph>
      <Paragraph testID="dialog-adapt-revision">revision: {revision}</Paragraph>
      <XStack flexWrap="wrap" gap="2">
        <Button
          testID="dialog-adapt-update"
          onPress={() => setRevision((previous) => previous + 1)}
        >
          Revise
        </Button>
        <Button testID="dialog-adapt-close" onPress={() => setOpen(false)}>
          Close record
        </Button>
        <Button
          testID="dialog-adapt-close-during-flip"
          onPress={() => {
            setAdapted(false)
            setTimeout(() => setOpen(false), 80)
          }}
        >
          Close during transfer
        </Button>
        <Button
          testID="dialog-adapt-reopen-during-exit"
          onPress={() => {
            setOpen(false)
            setTimeout(() => setOpen(true), 80)
          }}
        >
          Interrupt close
        </Button>
      </XStack>
    </YStack>
  )
}

export function DialogSheetAdaptHandoffCase() {
  const [open, setOpen] = useState(false)
  const [adapted, setAdapted] = useState(true)
  const [revision, setRevision] = useState(0)
  const [sheetSettled, setSheetSettled] = useState(false)
  useEffect(() => {
    host.__dialogAdaptHandoff = { setOpen, setAdapted, setRevision }
    return () => {
      delete host.__dialogAdaptHandoff
    }
  }, [])
  return (
    <YStack padding="4" gap="4">
      <XStack flexWrap="wrap" gap="2">
        <Button testID="dialog-adapt-open" onPress={() => setOpen(true)}>
          Inspect
        </Button>
        <Button
          testID="dialog-adapt-toggle"
          onPress={() => setAdapted((previous) => !previous)}
        >
          Change surface
        </Button>
        <Button
          testID="dialog-adapt-update-external"
          onPress={() => setRevision((previous) => previous + 1)}
        >
          Revise from outside
        </Button>
      </XStack>
      <Paragraph testID="dialog-adapt-state">{`open: ${open}; adapted: ${adapted}; revision: ${revision}`}</Paragraph>
      <Dialog modal open={open} onOpenChange={setOpen}>
        <Adapt when={adapted}>
          <Sheet
            modal
            snapPointsMode="fit"
            unmountChildrenWhenHidden
            dismissOnSnapToBottom
            transition="medium"
            onTransition={({ phase, cause, finished }) => {
              setSheetSettled(phase === 'end' && finished === true && cause !== 'close')
              if (phase === 'end' && finished !== false) {
                const observations = (host.__dialogAdaptSheetAnim ??= [])
                observations.push({ open: cause !== 'close', t: performance.now() })
              }
            }}
          >
            <Sheet.Overlay testID="dialog-adapt-sheet-overlay" opacity="enter:0 exit:0" />
            <Sheet.Container
              testID="dialog-adapt-sheet-frame"
              padding="4"
              paddingBottom="8"
            >
              <Sheet.Background
                testID={sheetSettled ? 'dialog-adapt-sheet-settled' : undefined}
              />
              <YStack testID="dialog-adapt-target">
                <Adapt.Contents />
              </YStack>
            </Sheet.Container>
          </Sheet>
        </Adapt>
        <Dialog.Portal>
          <Dialog.Overlay testID="dialog-adapt-dialog-overlay" opacity="enter:0 exit:0" />
          <Dialog.Content
            testID="dialog-adapt-dialog-content"
            width="90%"
            maxWidth={520}
            padding="4"
            opacity="enter:0 exit:0"
            y="enter:-8px exit:8px"
            scale="enter:0.98 exit:0.98"
          >
            <Inspection
              revision={revision}
              controls={{ setOpen, setAdapted, setRevision }}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </YStack>
  )
}

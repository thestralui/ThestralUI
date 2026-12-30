import { useEffect, useId, useState } from 'react'
import { Toast as PackageToast } from '@thestralui/ui/components/overlays/toast/index'
import { Toast as UiToast } from 'thestralui/unstyled'
import {
  Button,
  Text,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastItem,
  ToastTitle,
  XStack,
  YStack,
  toast,
} from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  { label: 'Package', Root: PackageToast },
  { label: 'UI', Root: UiToast },
  { label: 'Bundle', Root: Toast },
]

export function ToastDemoFixture() {
  return (
    <DemoVariants title="Undo an archive action" variants={variants}>
      {({ Root }) => <ArchiveNote Root={Root} />}
    </DemoVariants>
  )
}

function ArchiveNote({ Root }: Pick<(typeof variants)[number], 'Root'>) {
  const [archived, setArchived] = useState(false)
  const toasterId = useId()
  useEffect(
    () => () => {
      toast.dismiss(toasterId)
    },
    [toasterId]
  )
  return (
    <Root toasterId={toasterId} duration={6000} position="bottom-center">
      <Root.Viewport label="Note updates">
        <Root.List
          renderItem={({ toast: notice, index }) => (
            <ToastItem toast={notice} index={index} gap="2">
              <ToastTitle>Note archived</ToastTitle>
              <ToastDescription>Find it in the archive.</ToastDescription>
              <XStack gap="3">
                <ToastAction
                  onPress={() => {
                    setArchived(false)
                    toast.dismiss(notice.id)
                  }}
                >
                  <Text>Undo</Text>
                </ToastAction>
                <ToastClose aria-label="Dismiss confirmation" />
              </XStack>
            </ToastItem>
          )}
        />
      </Root.Viewport>
      <YStack gap="3">
        <Text>{archived ? 'In archive' : 'In inbox'}</Text>
        <Button
          onPress={() => {
            if (archived) {
              toast.dismiss(toasterId)
            } else {
              toast('Note archived', { id: toasterId, toasterId })
            }
            setArchived(!archived)
          }}
        >
          {archived ? 'Restore note' : 'Archive note'}
        </Button>
      </YStack>
    </Root>
  )
}

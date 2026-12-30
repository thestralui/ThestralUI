import { AlertDialog } from '@thestralui/ui/components/overlays/alert-dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Dismissable } from 'thestralui/unstyled'
import { Portal } from 'thestralui/unstyled'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import type { ComponentType, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const Modal: ComponentType<{ children: ReactNode; onRequestClose(): void }> =
  require('react-native-web/dist/exports/Modal').default
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: string[] = []
export type Surface = 'alert' | 'dialog' | 'sheet' | 'external' | 'controlled'
export function render(surface: Surface, open = true, cancelable = true) {
  const onOpenChange = (value: boolean) => {
    if (!value) events.push('dismiss')
  }
  const dialog = (
    <Dialog open={open} onOpenChange={onOpenChange} cancelable={cancelable}>
      <Dialog.Trigger asChild>
        <button type="button" id="trigger">
          Trigger
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content>
          <Dialog.Title>Preferences</Dialog.Title>
          <Dialog.Description>Change settings</Dialog.Description>
          <Dialog.Close asChild>
            <button type="button" id="action">
              Close
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
  let content = dialog
  if (surface === 'controlled') {
    content = (
      <Dialog.FocusScope enabled trapped>
        {dialog}
      </Dialog.FocusScope>
    )
  } else if (surface === 'alert') {
    content = (
      <AlertDialog open={open} cancelable={cancelable} onOpenChange={onOpenChange}>
        <AlertDialog.Portal>
          <AlertDialog.Content>
            <AlertDialog.Title>Saved</AlertDialog.Title>
            <AlertDialog.Description>Changes saved.</AlertDialog.Description>
            <AlertDialog.Action asChild>
              <button type="button" id="action">
                OK
              </button>
            </AlertDialog.Action>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog>
    )
  } else if (surface === 'sheet') {
    content = (
      <Sheet modal open={open} onOpenChange={onOpenChange}>
        <Sheet.Container>
          <button type="button" id="action">
            Save
          </button>
        </Sheet.Container>
      </Sheet>
    )
  } else if (surface === 'external') {
    content = (
      <Modal onRequestClose={() => events.push('parent')}>
        <button type="button" id="external">
          Open
        </button>
        {open && (
          <Portal open>
            <Dismissable onDismiss={() => events.push('layer')}>
              <button type="button" id="action">
                Option
              </button>
            </Dismissable>
          </Portal>
        )}
      </Modal>
    )
  }
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <input id="editor" defaultValue="Current draft" />
        {content}
      </ThestralUIProvider>
    )
  )
}

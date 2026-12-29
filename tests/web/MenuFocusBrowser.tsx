import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const changes: string[] = []
function Commands({ mode }: { mode: 'dialog' | 'triggerless' | 'outside' }) {
  const [open, setOpen] = useState(false)
  const [dialog, setDialog] = useState(false)
  return (
    <>
      <button
        type="button"
        id="outside"
        onClick={() => mode === 'triggerless' && setOpen(true)}
      >
        Outside
      </button>
      <Menu
        modal={mode === 'dialog'}
        open={open}
        onOpenChange={(next) => {
          changes.push('menu ' + next)
          if (
            !next &&
            mode === 'outside' &&
            changes.filter((c) => c === 'menu false').length === 1
          )
            return
          setOpen(next)
        }}
      >
        {mode !== 'triggerless' && (
          <Menu.Trigger asChild>
            <button type="button" id="trigger" onFocus={() => changes.push('trigger')}>
              Menu
            </button>
          </Menu.Trigger>
        )}
        <Menu.Portal>
          <Menu.Content onFocusOutside={(e) => e.cancel()}>
            <Menu.Item
              onSelect={() => {
                if (mode === 'dialog') {
                  changes.push('selected')
                  setDialog(true)
                }
              }}
            >
              Settings
            </Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      <Dialog open={dialog} onOpenChange={setDialog}>
        <Dialog.Portal>
          <Dialog.Content aria-label="Preferences">
            <input aria-label="Name" />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </>
  )
}
export function render(mode: Parameters<typeof Commands>[0]['mode']) {
  root.render(
    <ThestralUIProvider config={config}>
      <Commands mode={mode} />
    </ThestralUIProvider>
  )
}

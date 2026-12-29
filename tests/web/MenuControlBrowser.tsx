import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const host = document.createElement('div')
document.body.append(host)
const root = createRoot(host)

function mount(content: ReactNode) {
  flushSync(() => {
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        {content}
      </ThestralUIProvider>
    )
  })
}

export function controlled(open: boolean) {
  mount(
    <Menu open={open}>
      <Menu.Trigger width={100} id="trigger">
        Actions
      </Menu.Trigger>
      <Menu.Portal forceMount>
        <Menu.Content width={190} backgroundColor="background" borderWidth={1}>
          <Menu.Item>Rename</Menu.Item>
          <Menu.Item>Archive</Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}

export function handoff() {
  mount(
    <Menu.TriggerGroup>
      <Menu open>
        <Menu.Trigger asChild>
          <button type="button">File</button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content>
            <Menu.Item>Open</Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
      <Menu>
        <Menu.Trigger asChild>
          <button type="button">Edit</button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content>
            <Menu.Item>Paste</Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </Menu.TriggerGroup>
  )
}

export const dismissed: boolean[] = []
export function dialogMenu(open: boolean) {
  mount(
    <Dialog open onOpenChange={(next) => dismissed.push(next)}>
      <Dialog.Portal>
        <Dialog.Content aria-label="Settings">
          <Menu open={open}>
            <Menu.Trigger>Actions</Menu.Trigger>
            <Menu.Portal>
              <Menu.Content opacity="1 exit:0" transition={{ duration: 1200 }}>
                <Menu.Item>Rename</Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  )
}

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const events: string[] = []
export function render(mode: 'existing' | 'cancel' | 'nested' | 'disabled') {
  const content = (
    <>
      <input aria-label="Destination" id="target" />
      <Menu onOpenChange={(open) => !open && events.push('close')}>
        <Menu.Trigger asChild>
          <button type="button" id="trigger">
            Commands
          </button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content>
            <Menu.Item
              id="command"
              disabled={mode === 'disabled'}
              onPress={() => {
                events.push('press')
                if (mode === 'nested') {
                  const background = document.getElementById('background')!
                  events.push(background.closest('[inert]') ? 'isolated' : 'exposed')
                }
                const target = document.getElementById('target')!
                target.focus()
                if (document.activeElement === target) events.push('focused')
              }}
              onSelect={(event) => {
                events.push('select')
                if (mode === 'cancel') event.preventDefault()
              }}
            >
              Edit
            </Menu.Item>
            <Menu.Item>Other</Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </>
  )
  root.render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <button type="button" id="background">
        Document
      </button>
      {mode === 'nested' ? (
        <Dialog open>
          <Dialog.Portal>
            <Dialog.Content aria-label="Editor">{content}</Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      ) : (
        content
      )}
    </ThestralUIProvider>
  )
}

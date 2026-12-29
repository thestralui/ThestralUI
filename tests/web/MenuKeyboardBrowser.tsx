import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { useState } from 'react'

const root = createRoot(document.body.appendChild(document.createElement('div')))
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const changes: boolean[] = []
export { changes }

function Translated() {
  const [label, setLabel] = useState('Old')
  return <span onDoubleClick={() => setLabel('Translated')}>{label}</span>
}

export function render(
  mode: 'items' | 'trigger' | 'submenu' | 'group' | 'scroll',
  disable = false
) {
  flushSync(() => {
    root.render(
      <ThestralUIProvider config={config}>
        {mode === 'group' ? (
          <Menu.TriggerGroup>
            <Menu>
              <Menu.Trigger disabled={disable}>File</Menu.Trigger>
            </Menu>
            <Menu>
              <Menu.Trigger>Edit</Menu.Trigger>
            </Menu>
          </Menu.TriggerGroup>
        ) : (
          <Menu open={mode === 'trigger' ? undefined : true} modal={false}>
            <Menu.Trigger width={100}>Actions</Menu.Trigger>
            <Menu.Portal>
              <Menu.Content width={240} onInteractOutside={(event) => event.cancel()}>
                {mode === 'scroll' ? (
                  <Menu.ScrollView testID="scroll">
                    <Menu.Item>Copy</Menu.Item>
                    <Menu.Item>Paste</Menu.Item>
                  </Menu.ScrollView>
                ) : mode === 'submenu' ? (
                  <Menu.Sub open={disable} onOpenChange={(open) => changes.push(open)}>
                    <Menu.SubTrigger>More</Menu.SubTrigger>
                    <Menu.Portal>
                      <Menu.SubContent>
                        <Menu.CheckboxItem checked>Notifications</Menu.CheckboxItem>
                        <Menu.Item>Always</Menu.Item>
                      </Menu.SubContent>
                    </Menu.Portal>
                  </Menu.Sub>
                ) : (
                  <>
                    <Menu.Item style={{ visibility: 'hidden' }}>Hidden</Menu.Item>
                    <Menu.Item style={{ opacity: 0 }}>Invisible</Menu.Item>
                    <Menu.Item id="first">Start</Menu.Item>
                    <Menu.Item style={{ visibility: 'hidden' }}>Zoom out</Menu.Item>
                    <Menu.Item id="a">Archive</Menu.Item>
                    <Menu.Item id="b">Archive</Menu.Item>
                    <Menu.Item id="emoji">🐘 Elephant</Menu.Item>
                    <Menu.Item id="translated">
                      <Translated />
                    </Menu.Item>
                    <Menu.Item id="zoom">Zoom in</Menu.Item>
                    <input aria-label="Search" />
                    <Menu.Item aria-hidden id="decorative">
                      Decorative
                    </Menu.Item>
                  </>
                )}
              </Menu.Content>
            </Menu.Portal>
          </Menu>
        )}
      </ThestralUIProvider>
    )
  })
}

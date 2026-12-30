import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { useState } from 'react'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const changes: string[] = []
type Mode = 'vertical' | 'sibling' | 'tall' | 'group' | 'nested' | 'veto'
function Commands({ mode }: { mode: Mode }) {
  const [open, setOpen] = useState(false)
  const [sibling, setSibling] = useState(true)
  return (
    <Menu defaultOpen modal={false}>
      <Menu.Trigger width={108}>Actions</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content width={155} backgroundColor="background">
          {mode === 'group' ? (
            <Menu modal={false}>
              <Menu.Trigger id="inside">Nested trigger</Menu.Trigger>
              <Menu.Portal>
                <Menu.Content>
                  <Menu.Item>Copy</Menu.Item>
                </Menu.Content>
              </Menu.Portal>
            </Menu>
          ) : mode === 'nested' ? (
            <Menu.Item onSelect={() => changes.push('item')} preventCloseOnSelect>
              <button type="button" onClick={() => changes.push('button')}>
                Open preview
              </button>
            </Menu.Item>
          ) : (
            <>
              <Menu.Sub
                open={open}
                onOpenChange={(next) => {
                  changes.push('sub ' + next)
                  setOpen(next)
                }}
                placement={mode === 'vertical' ? 'bottom-start' : 'right-start'}
                allowFlip={false}
                offset={mode === 'vertical' ? 76 : 12}
              >
                <Menu.SubTrigger id="more">More</Menu.SubTrigger>
                <Menu.Portal>
                  <Menu.SubContent
                    id="sub"
                    width={170}
                    backgroundColor="background"
                    onInteractOutside={(e) => {
                      if (mode === 'veto') {
                        changes.push('outside')
                        e.cancel()
                      }
                    }}
                  >
                    {Array.from({ length: mode === 'tall' ? 45 : 5 }, (_, i) => (
                      <Menu.Item key={String(i)}>{`Option ${i + 1}`}</Menu.Item>
                    ))}
                  </Menu.SubContent>
                </Menu.Portal>
              </Menu.Sub>
              <Menu.Item id="next">Other</Menu.Item>
              {sibling && (
                <Menu.Sub>
                  <Menu.SubTrigger id="sibling">Another submenu</Menu.SubTrigger>
                </Menu.Sub>
              )}
              <button type="button" id="remove" onClick={() => setSibling(false)}>
                Remove
              </button>
            </>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  )
}
export function render(mode: Mode) {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        {mode === 'group' ? (
          <Menu.TriggerGroup>
            <Commands mode={mode} />
          </Menu.TriggerGroup>
        ) : (
          <Commands mode={mode} />
        )}
      </ThestralUIProvider>
    )
  )
  if (mode === 'tall') document.getElementById('more')?.click()
}

export function renderModalSubmenu() {
  root.render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <div style={{ height: 1500 }}>
        <Menu defaultOpen>
          <Menu.Trigger>Actions</Menu.Trigger>
          <Menu.Portal>
            <Menu.Content width={120}>
              <Menu.Sub>
                <Menu.SubTrigger>More</Menu.SubTrigger>
                <Menu.Portal>
                  <Menu.SubContent id="choices" width={164} maxHeight={180}>
                    {Array.from({ length: 25 }, (_, index) => (
                      <Menu.Item key={String(index)}>{`Choice ${index + 1}`}</Menu.Item>
                    ))}
                  </Menu.SubContent>
                </Menu.Portal>
              </Menu.Sub>
            </Menu.Content>
          </Menu.Portal>
        </Menu>
      </div>
    </ThestralUIProvider>
  )
}

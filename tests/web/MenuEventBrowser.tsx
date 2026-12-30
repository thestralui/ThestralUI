import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { Tabs } from '@thestralui/ui/components/navigation/tabs/index'
import { createRoot } from 'react-dom/client'

const root = createRoot(document.body.appendChild(document.createElement('div')))
const config = createThestralUI(getDefaultThestralUIConfig('web'))
export const events: string[] = []
export let trustedNavigation = false

export function render(
  mode: 'tabs' | 'menu' | 'modal' | 'group' | 'hover' | 'nonmodal',
  disabled = false
) {
  const trigger = <Menu.Trigger id="trigger">Actions</Menu.Trigger>
  const panel = (
    <Menu.Portal forceMount={mode === 'hover'}>
      <Menu.Content width={215} onInteractOutside={(e) => e.cancel()}>
        <Menu.Item id="open">Open</Menu.Item>
        <Menu.Item id="archive">Archive</Menu.Item>
        <Menu.Item id="browse">Browse</Menu.Item>
        {mode === 'hover' && (
          <Menu.Sub onOpenChange={(open) => events.push('submenu ' + open)}>
            <Menu.SubTrigger disabled={disabled}>More</Menu.SubTrigger>
            <Menu.Portal>
              <Menu.SubContent>
                <Menu.Item>Nested</Menu.Item>
              </Menu.SubContent>
            </Menu.Portal>
          </Menu.Sub>
        )}
      </Menu.Content>
    </Menu.Portal>
  )
  root.render(
    <ThestralUIProvider config={config}>
      {mode === 'tabs' ? (
        <Tabs defaultValue="one" activationMode="manual">
          <Tabs.List>
            <Tabs.Tab value="one">First</Tabs.Tab>
            <Tabs.Tab value="two" asChild>
              <a
                href="#history"
                onClick={(event) => {
                  trustedNavigation = event.isTrusted
                  events.push('followed')
                }}
              >
                History
              </a>
            </Tabs.Tab>
          </Tabs.List>
        </Tabs>
      ) : (
        <>
          <Menu
            modal={mode === 'modal' || mode === 'group'}
            open={mode === 'menu' ? undefined : true}
            onOpenChange={(next) => events.push(next ? 'open' : 'close')}
          >
            {mode === 'group' ? (
              <Menu.TriggerGroup>{trigger}</Menu.TriggerGroup>
            ) : (
              trigger
            )}
            {panel}
          </Menu>
          <button type="button" id="outside">
            Outside
          </button>
          <div style={{ height: 3000 }} />
        </>
      )}
    </ThestralUIProvider>
  )
}

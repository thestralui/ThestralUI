import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('div')))

export function render(mode: 'shared' | 'custom' | 'items') {
  root.render(
    <ThestralUIProvider config={config}>
      <Menu modal={false}>
        <Menu.Trigger asChild>
          <button type="button" id={mode === 'custom' ? 'source' : undefined}>
            File
          </button>
        </Menu.Trigger>
        {mode === 'shared' && (
          <Menu.Trigger asChild>
            <button type="button">Edit</button>
          </Menu.Trigger>
        )}
        <Menu.Portal>
          <Menu.Content id={mode === 'custom' ? 'commands' : undefined} minWidth={160}>
            <Menu.Group>
              <Menu.Label>Tools</Menu.Label>
              <Menu.Item textValue="Print">
                <span aria-hidden="true">
                  <svg width="10" height="10" />
                </span>
              </Menu.Item>
              <Menu.Item textValue="Remove" aria-label="Delete">
                Trash
              </Menu.Item>
            </Menu.Group>
            <Menu.RadioGroup aria-label="Theme" value="day">
              <Menu.RadioItem value="day">Light</Menu.RadioItem>
              <Menu.RadioItem value="night">Dark</Menu.RadioItem>
            </Menu.RadioGroup>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </ThestralUIProvider>
  )
}

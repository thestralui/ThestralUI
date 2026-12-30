import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { createRoot } from 'react-dom/client'

export const selections: string[] = []
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = document.createElement('div')
document.body.append(root)
createRoot(root).render(
  <ThestralUIProvider config={config}>
    <Menu open>
      <Menu.Trigger>Open</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content>
          {['First', 'Second'].map((name) => (
            <Menu.Item
              key={name}
              preventCloseOnSelect
              onSelect={() => selections.push(name)}
            >
              {name}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu>
  </ThestralUIProvider>
)

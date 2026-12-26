import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Menu } from '@thestralui/menu'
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

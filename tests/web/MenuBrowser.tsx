import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { RovingFocusGroup } from 'thestralui/unstyled'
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

export function direction() {
  document.documentElement.dir = 'rtl'
  mount(
    <RovingFocusGroup orientation="horizontal">
      <RovingFocusGroup.Item id="one">First</RovingFocusGroup.Item>
      <RovingFocusGroup.Item id="two">Second</RovingFocusGroup.Item>
    </RovingFocusGroup>
  )
}

export function aligned() {
  document.documentElement.dir = 'rtl'
  mount(
    <div style={{ padding: 140 }}>
      <Menu open dir="rtl">
        <Menu.Trigger width={80}>Options</Menu.Trigger>
        <Menu.Portal>
          <Menu.Content width={180} backgroundColor="background" borderWidth={1}>
            <Menu.Item>Settings</Menu.Item>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </div>
  )
}

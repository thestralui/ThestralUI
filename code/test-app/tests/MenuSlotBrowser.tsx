import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { RovingFocusGroup as Group } from '@thestralui/roving-focus'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const root = createRoot(document.body.appendChild(document.createElement('div')))
const config = createThestralUI(getDefaultThestralUIConfig('web'))
export const presses: string[] = []
export function render() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Group
          asChild="except-style-web"
          style={{ backgroundColor: 'red' }}
          onPress={() => presses.push('group')}
        >
          <div id="group">
            <Group.Item asChild tabIndex={-1}>
              <button type="button" id="disabled" tabIndex={0}>
                Disabled
              </button>
            </Group.Item>
            <Group.Item asChild>
              <button type="button" id="enabled" tabIndex={0}>
                Enabled
              </button>
            </Group.Item>
          </div>
        </Group>
      </ThestralUIProvider>
    )
  )
}

import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { RovingFocusGroup as Group } from '@thestralui/roving-focus'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const host = document.body.appendChild(document.createElement('div'))
export const after = document.body.appendChild(document.createElement('button'))
export const reasons: string[] = []
export const sources: string[] = []
export const focusCalls: (FocusOptions | undefined)[] = []
let root: ReturnType<typeof createRoot>

export function render(
  mode: 'normal' | 'shadow' | 'input' | 'removed' | 'disabled' | 'entry' = 'normal'
) {
  root ??= createRoot(mode === 'shadow' ? host.attachShadow({ mode: 'open' }) : host)
  if (mode === 'entry') host.style.marginTop = '2000px'
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Group
          orientation="horizontal"
          id="group"
          onCurrentTabStopIdChange={(_id, details) => {
            reasons.push(details.reason)
            sources.push(details.event?.type ?? 'missing')
          }}
        >
          {mode === 'input' ? (
            <Group.Item asChild>
              <input id="one" defaultValue="first" />
            </Group.Item>
          ) : (
            <Group.Item id="one">One</Group.Item>
          )}
          {mode !== 'removed' && (
            <Group.Item
              id="two"
              aria-disabled={mode === 'disabled'}
              tabIndex={mode === 'disabled' ? -1 : 0}
            >
              Two
            </Group.Item>
          )}
          <Group.Item id="three">Three</Group.Item>
        </Group>
      </ThestralUIProvider>
    )
  )
  if (mode === 'entry') {
    const one = document.getElementById('one')!
    const focus = one.focus.bind(one)
    one.focus = (options) => {
      focusCalls.push(options)
      focus(options)
    }
  }
}

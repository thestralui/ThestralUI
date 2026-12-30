import { createAnimations } from 'thestralui/animations/css'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI({
  ...getDefaultThestralUIConfig('web'),
  animations: createAnimations({ fade: 'linear 2s' }),
})
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: string[] = []
export function render(open: boolean) {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Popover open={open}>
          <Popover.Trigger asChild>
            <button id="trigger" type="button">
              Settings
            </button>
          </Popover.Trigger>
          <Popover.Content
            transition="fade"
            opacity="1 exit:0"
            trapFocus
            enableRemoveScroll
            onEscapeKeyDown={() => events.push('escape')}
          >
            <button id="inside" type="button">
              Option
            </button>
          </Popover.Content>
        </Popover>
        <input id="outside" aria-label="Search" />
      </ThestralUIProvider>
    )
  )
}

import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

export { Dialog }

export function show(setup: typeof createThestralUI = createThestralUI) {
  const config = setup(defaultConfig)
  const root = createRoot(document.body.appendChild(document.createElement('main')))
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Dialog defaultOpen>
          <Dialog.Portal>
            <Dialog.Content>
              <Dialog.Title>Preferences</Dialog.Title>
              <Dialog.Description>Choose a layout</Dialog.Description>
              <Dialog.Close asChild>
                <button type="button">Done</button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog>
      </ThestralUIProvider>
    )
  )
}

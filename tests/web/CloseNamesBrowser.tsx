import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Dialog } from '@thestralui/dialog'
import { Toast } from '@thestralui/toast'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
function Caption() {
  return <span>Finish</span>
}
function Icon() {
  return <span aria-hidden>×</span>
}
export function render() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Dialog>
          <Dialog.Close aria-label="Exit panel">
            <Caption />
          </Dialog.Close>
          <Dialog.Close aria-label="Exit account">
            <Icon />
          </Dialog.Close>
        </Dialog>
        <Toast>
          <Toast.Close aria-label="Remove notice">
            <Icon />
          </Toast.Close>
        </Toast>
      </ThestralUIProvider>
    )
  )
}

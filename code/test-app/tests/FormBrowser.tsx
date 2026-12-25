import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { Fieldset, Label } from 'thestralui'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'

const config = createThestralUI(getDefaultThestralUIConfig())
const host = document.createElement('div')
document.body.append(host)
const root = createRoot(host)

export function fieldsets() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div style={{ width: 250 }}>
          <Fieldset id="padded" width="100%" disableClassName padding={24}>
            <span>Delivery</span>
          </Fieldset>
          <Fieldset id="plain">
            <span>Billing</span>
          </Fieldset>
        </div>
      </ThestralUIProvider>
    )
  )
}

export function captions() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div style={{ width: 210 }}>
          <Label id="mixed" width={180}>
            Please <strong>read</strong> this notice before continuing
          </Label>
          <Label id="aligned" width={180} textAlign="right">
            Right
          </Label>
          <Label id="clipped" width={145} numberOfLines={1}>
            A very long single line caption for a delivery address
          </Label>
        </div>
      </ThestralUIProvider>
    )
  )
}

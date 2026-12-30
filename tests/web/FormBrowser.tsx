import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Fieldset, Label } from 'thestralui'
import { Form } from '@thestralui/ui/components/forms/form/index'
import { Switch } from '@thestralui/ui/components/forms/switch/index'
import { Checkbox } from '@thestralui/ui/components/forms/checkbox/index'
import { RadioGroup } from '@thestralui/ui/components/forms/radio-group/index'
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
          <Fieldset id="horizontal" horizontal>
            <div>City</div>
            <div>State</div>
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

export const submissions: string[] = []
export function checkout() {
  const size = { width: 48, height: 28, margin: 5 }
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Form
          onSubmit={() => {
            submissions.push('submit')
          }}
        >
          <input name="first" />
          <input name="last" />
          <Checkbox {...size} id="terms" name="terms" />
          <Switch {...size} id="sound" name="sound" />
          <RadioGroup name="food">
            <RadioGroup.Item {...size} id="pear" value="pear" />
            <RadioGroup.Item {...size} id="lime" value="lime" />
          </RadioGroup>
          <Form.Trigger
            onPress={() => {
              submissions.push('press')
            }}
          >
            <span>Send</span>
          </Form.Trigger>
        </Form>
      </ThestralUIProvider>
    )
  )
}

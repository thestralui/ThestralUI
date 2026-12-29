import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { KeyboardAvoidingView } from '@thestralui/ui/components/overlays/sheet/keyboard-avoiding-view'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
export const events: string[] = []
export function render() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <KeyboardAvoidingView
          id="host"
          onStartShouldSetResponder={() => true}
          onResponderGrant={() => {
            events.push('grant')
          }}
          onResponderRelease={() => events.push('release')}
        >
          Panel
        </KeyboardAvoidingView>
      </ThestralUIProvider>
    )
  )
}

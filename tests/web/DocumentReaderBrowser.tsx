import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { defaultConfig } from 'thestralui/presets/v6'
import { WebView } from 'thestralui/glass/native'

const config = createThestralUI(defaultConfig)
const root = createRoot(document.body.appendChild(document.createElement('div')))
export const violations: string[] = []
export function show() {
  document.addEventListener('securitypolicyviolation', (event) => {
    if (event.effectiveDirective.includes('trusted-types'))
      violations.push(event.effectiveDirective)
  })
  const policy = document.createElement('meta')
  policy.httpEquiv = 'Content-Security-Policy'
  policy.content = "require-trusted-types-for 'script'; trusted-types 'none'"
  document.head.appendChild(policy)
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <WebView
          title="Schedule"
          source={{
            html: '<base href="./summer/"><h1>Trains</h1><a href="#night">Night</a><p id="night">21:45</p><script>document.querySelector("h1").textContent="Script ran"</script>',
          }}
        />
      </ThestralUIProvider>
    )
  )
}

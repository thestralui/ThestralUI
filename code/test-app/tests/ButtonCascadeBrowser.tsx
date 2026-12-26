import { defaultConfig } from '@thestralui/config/v6'
import { createRoot } from 'react-dom/client'
import { Button, createThestralUI, ThestralUIProvider } from 'thestralui'

const config = createThestralUI(defaultConfig)

export function render() {
  createRoot(document.body.appendChild(document.createElement('main'))).render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button>Default</Button>
      <Button className="action">Publish</Button>
      <Button className="action" variant="destructive">
        Delete
      </Button>
      <Button className="action" backgroundColor="#123456">
        Custom
      </Button>
    </ThestralUIProvider>
  )
}

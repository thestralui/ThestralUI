import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'
import { defaultConfig } from '@thestralui/config/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui'

const config = createThestralUI(defaultConfig)
type DocsConfig = typeof config
declare module 'thestralui' {
  interface ThestralUICustomConfig extends DocsConfig {}
}

export function mount(Example: ComponentType) {
  const container = document.getElementById('live-example')!
  createRoot(container).render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Example />
    </ThestralUIProvider>
  )
}

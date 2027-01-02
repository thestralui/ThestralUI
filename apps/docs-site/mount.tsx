import { createRoot } from 'react-dom/client'
import type { ComponentType } from 'react'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui'

// The page has its own palette. Scope the reader's color scheme to the demo.
const config = createThestralUI({
  ...defaultConfig,
  settings: { ...defaultConfig.settings, shouldAddPrefersColorThemes: false },
})
type DocsConfig = typeof config
declare module 'thestralui' {
  interface ThestralUICustomConfig extends DocsConfig {}
}

export function mount(Example: ComponentType) {
  const root = createRoot(document.getElementById('live-example')!)
  const dark = matchMedia('(prefers-color-scheme: dark)')
  function render() {
    root.render(
      <ThestralUIProvider
        config={config}
        isSubtreeRoot
        defaultTheme={dark.matches ? 'dark' : 'light'}
      >
        <Example />
      </ThestralUIProvider>
    )
  }
  dark.addEventListener('change', render)
  render()
}

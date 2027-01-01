import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { useEffect } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'

const base = getDefaultThestralUIConfig('web')
const config = createThestralUI({
  ...base,
  settings: {
    ...base.settings,
    addThemeClassName: 'html',
    shouldAddPrefersColorThemes: true,
  },
  themes: {
    light: { background: '#fcfaf8', color: '#123456' },
    dark: { background: '#041123', color: '#fedcba' },
  },
})

function Document({ ready }: { ready?: () => void }) {
  useEffect(() => ready?.(), [ready])
  return (
    <ThestralUIProvider config={config} defaultTheme="dark" disableInjectCSS>
      <main style={{ background: 'var(--background)', color: 'var(--color)' }}>
        Inbox
      </main>
    </ThestralUIProvider>
  )
}

export function paint() {
  const style = document.createElement('style')
  style.textContent = config.getCSS()
  document.head.append(style)
  document.body.innerHTML = renderToString(<Document />)
}

export function hydrate() {
  return new Promise<void>((resolve, reject) => {
    hydrateRoot(document.body, <Document ready={resolve} />, {
      onRecoverableError: reject,
    })
  })
}

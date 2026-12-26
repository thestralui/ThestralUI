import { createRoot } from 'react-dom/client'
import { ThestralUIProvider, View } from 'thestralui'
import config from '../../thestralui.config'

// Rule 4. A zero root has no provider: the bundler loads the generated CSS and
// the compiler lowers static Theme nodes, so nothing needs parsed config.
function ProviderRoot() {
  return (
    <ThestralUIProvider config={config} defaultTheme="dark">
      <View data-testid="zero-root" p={24} />
    </ThestralUIProvider>
  )
}

createRoot(document.getElementById('root')!).render(<ProviderRoot />)

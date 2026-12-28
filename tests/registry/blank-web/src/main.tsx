import { createRoot } from 'react-dom/client'
import { ThestralUIProvider } from 'thestralui'
import config from '../thestralui.config'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <ThestralUIProvider config={config} defaultTheme="light">
    <App />
  </ThestralUIProvider>
)

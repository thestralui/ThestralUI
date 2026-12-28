import { createRoot } from 'react-dom/client'
import { ThestralUIProvider } from 'thestralui'
import config from '../../thestralui.config'
import { DifferentialTree } from './differential-tree'

createRoot(document.getElementById('root')!).render(
  <ThestralUIProvider config={config} defaultTheme="light">
    <DifferentialTree />
  </ThestralUIProvider>
)

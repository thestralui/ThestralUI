// frozen parser-cluster fixture; CORE remains bound to size.tsx
import { createRoot } from 'react-dom/client'
import { ThestralUIProvider } from 'thestralui'
import { ParserClusterFixture } from '../../shared/parserClusterFixture'
import config from './thestralui.config'

createRoot(document.getElementById('root')!).render(
  <ThestralUIProvider config={config} defaultTheme="light">
    <ParserClusterFixture />
  </ThestralUIProvider>
)

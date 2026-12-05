import { hydrateRoot } from 'react-dom/client'
import { App } from './App'

hydrateRoot(document.getElementById('root')!, <App path={location.pathname} />, {
  onRecoverableError: (error) => window.reportError(error),
})

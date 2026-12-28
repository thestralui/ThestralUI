import { createRoot } from 'react-dom/client'
import { View } from 'thestralui'

function Rule1Fixed() {
  return <View data-testid="zero-root" p={24} />
}

createRoot(document.getElementById('root')!).render(<Rule1Fixed />)

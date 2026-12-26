import { createRoot } from 'react-dom/client'
import { View } from 'thestralui'

function Rule6Fixed() {
  return <View data-testid="zero-root" position="relative" p={24} />
}

createRoot(document.getElementById('root')!).render(<Rule6Fixed />)

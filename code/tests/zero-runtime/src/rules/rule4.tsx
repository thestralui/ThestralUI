import { createRoot } from 'react-dom/client'
import { View } from 'thestralui'

// Rule 4. A component `theme` prop is a runtime component theme boundary.
function Rule4() {
  return <View data-testid="zero-root" theme="dark" p={24} />
}

createRoot(document.getElementById('root')!).render(<Rule4 />)

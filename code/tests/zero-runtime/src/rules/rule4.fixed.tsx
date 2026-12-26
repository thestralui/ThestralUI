import { createRoot } from 'react-dom/client'
import { Theme, View } from 'thestralui'

function Rule4Fixed() {
  return (
    <Theme name="dark">
      <View data-testid="zero-root" p={24} />
    </Theme>
  )
}

createRoot(document.getElementById('root')!).render(<Rule4Fixed />)

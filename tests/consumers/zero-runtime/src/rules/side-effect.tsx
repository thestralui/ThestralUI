import { createRoot } from 'react-dom/client'
// a bare side-effect ThestralUI import: its effects are unknown, so erasure refuses
// to remove it rather than guessing
import 'thestralui/styling'
import { View } from 'thestralui'

function SideEffect() {
  return <View data-testid="zero-root" p={24} />
}

createRoot(document.getElementById('root')!).render(<SideEffect />)

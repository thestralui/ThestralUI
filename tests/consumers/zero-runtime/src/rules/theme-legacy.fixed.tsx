import { createRoot } from 'react-dom/client'
import { ThemeUpdate, View } from 'thestralui'

function ThemeUpdateValue() {
  return (
    <ThemeUpdate background="#123456">
      <View data-testid="zero-root" backgroundColor="background" p={24} />
    </ThemeUpdate>
  )
}

createRoot(document.getElementById('root')!).render(<ThemeUpdateValue />)

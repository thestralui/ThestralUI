import { createRoot } from 'react-dom/client'
import { ThemeUpdate, View } from 'thestralui'

function ThemeModifierThemeValue() {
  return (
    <ThemeUpdate background="#112233 dark:#445566">
      <View data-testid="zero-root" backgroundColor="background" p={24} />
    </ThemeUpdate>
  )
}

createRoot(document.getElementById('root')!).render(<ThemeModifierThemeValue />)

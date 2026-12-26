import { createRoot } from 'react-dom/client'
import { Theme, View } from 'thestralui'

// Only this fixture exercises the removed inline-value spelling. Keep the
// literal narrow so other legacy values still fail the type check.
declare module 'thestralui' {
  interface ThemeProps {
    background?: '#123456'
  }
}

function RemovedThemeValueSpelling() {
  return (
    <Theme background="#123456">
      <View data-testid="zero-root" backgroundColor="background" p={24} />
    </Theme>
  )
}

createRoot(document.getElementById('root')!).render(<RemovedThemeValueSpelling />)

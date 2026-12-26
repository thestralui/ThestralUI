import { defaultConfig } from '@thestralui/config/v6'
import { createRoot } from 'react-dom/client'
import { Theme, View } from 'thestralui'

// Rule 4. An open-ended runtime theme name: nothing enumerates it at build time,
// so no set of static classes can stand in for it.
function isThemeName(name: string | null): name is keyof typeof defaultConfig.themes {
  return name !== null && Object.hasOwn(defaultConfig.themes, name)
}

const requested = new URLSearchParams(location.search).get('theme')
const themeName = isThemeName(requested) ? requested : 'light'

function DynamicThemeName() {
  return (
    <Theme name={themeName}>
      <View data-testid="zero-root" p={24} />
    </Theme>
  )
}

createRoot(document.getElementById('root')!).render(<DynamicThemeName />)

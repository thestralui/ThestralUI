import './configure'
import { expect, test, vi } from 'vitest'
import { createNativeNavigationTheme } from '@thestralui/private-ui/navigation-theme'
import { systemStackTheme } from '../../packages/ui/src/components/navigation/navigation-stack/system-stack-theme.native'
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: { OS: 'ios', Version: 26 },
  PlatformColor: (name: string) => 'device-' + name,
  Appearance: {
    getColorScheme: () => 'light',
    addChangeListener: () => ({ remove() {} }),
  },
}))
test('an iOS stack using a dark app palette keeps readable header ink on a light device', () => {
  const theme = createNativeNavigationTheme(
    { color: '#ffeeff', background: '#100810', accent: '#ffaaff' },
    'dark'
  )
  expect(systemStackTheme(theme).colors).toMatchObject({
    card: '#100810',
    text: '#ffeeff',
    primary: '#ffaaff',
  })
})

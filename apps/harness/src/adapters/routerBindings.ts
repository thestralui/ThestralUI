// The package accepts symbols as string data. The app narrows them against its installed router.
import type { NavigationTab } from '../../../../packages/ui/src/components/navigation/navigation-tabs/navigation-tab-types'
export type SFSymbol = NonNullable<NavigationTab['symbol']>
export type { TabRouter } from '../../../../packages/ui/src/components/navigation/navigation-tabs/navigation-tab-types'
export type { NavigationStackHosts } from '../../../../packages/ui/src/components/navigation/navigation-stack/stack-hosts'
export type { NavigationItem } from '../../../../packages/ui/src/components/navigation/navigation-stack/stack-types'
export type { useNativeNavigationTheme } from '../../../../packages/ui/src/components/navigation/navigation-stack/use-native-navigation-theme'

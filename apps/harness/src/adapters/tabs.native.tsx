import { useContext, type ComponentType } from 'react'
import { screenHosts } from '../../../../packages/integrations/system-ui/react-native-screens/src/navigation.native'
import {
  NavigationScreens,
  NavigationScreenProvider,
} from '../../../../packages/ui/src/components/navigation/navigation-stack/navigation-layout'
import * as views from '../../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native'
import { withTabRouter } from './tabEntry'

export * from '../../../../packages/ui/src/components/navigation/navigation-tabs/tabs.native'
export type { TabRouter, NavigationTabsProps } from './tabEntry'

export const NavigationTabs = withTabRouter(views.NavigationTabs)

// Existing apps provide only router components. Respect an explicit screen
// binding and defer all optional native module lookup to its first use.
function withScreens<Props extends object>(View: ComponentType<Props>) {
  return function ScreenContent(props: Props) {
    const supplied = useContext(NavigationScreens)
    if (supplied) return <View {...props} />
    return (
      <NavigationScreenProvider value={screenHosts}>
        <View {...props} />
      </NavigationScreenProvider>
    )
  }
}

export const NavigationSplitView = withScreens(views.NavigationSplitView)
export const NavigationScrollContent = withScreens(views.NavigationScrollContent)

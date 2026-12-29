import * as views from '../../../../packages/ui/src/components/navigation/navigation-tabs/tabs'
import { withTabRouter } from './tabEntry'

export * from '../../../../packages/ui/src/components/navigation/navigation-tabs/tabs'
export type { TabRouter, NavigationTabsProps } from './tabEntry'

export const NavigationTabs = withTabRouter(views.NavigationTabs)

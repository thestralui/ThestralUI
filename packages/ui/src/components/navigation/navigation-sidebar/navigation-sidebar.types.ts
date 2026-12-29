import type { NavigationTab } from '../navigation-tabs/navigation-tab-types'
export interface NavigationSidebarProps {
  items: readonly NavigationTab[]
  selected?: string
  onSelect: (name: string) => void
  title?: string
  testID?: string
}

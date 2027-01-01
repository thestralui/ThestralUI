import type { NavigationTab } from '../navigation-tabs/navigation-tab-types'
export interface NavigationSidebarProps {
  items: readonly (NavigationTab & {
    /** On web, this router link renders the row and owns navigation. */
    render?: React.ReactElement
  })[]
  selected?: string
  onSelect: (name: string) => void
  title?: string
  testID?: string
}

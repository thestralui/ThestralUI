import {
  navigationHost,
  navigationPlatform,
} from '../navigation-stack/native-navigation-host'
import { Platform } from '../navigation-stack/navigation-primitives'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import type { NavigationSidebarProps } from './navigation-sidebar.types'
const Sidebar = navigationHost<{
  testID?: string
  style: { width: number } | { flex: number }
  configuration: object
  onAction: (event: { nativeEvent: { id: string } }) => void
}>('NavigationSidebar', Platform.OS === 'android' ? 'android' : 'ios')

export function NavigationSidebar({
  items,
  selected,
  onSelect,
  title,
  testID,
}: NavigationSidebarProps) {
  const { theme } = useNativeNavigationTheme()
  const android = navigationPlatform() === 'android'
  if (!Sidebar) return null
  return (
    <Sidebar
      testID={testID}
      style={android ? { width: 80 } : { flex: 1 }}
      configuration={{
        kind: 'rail',
        dark: theme.dark,
        title: title ?? '',
        items: items.map((item) => ({
          id: item.name,
          testID: item.testID,
          label: item.label,
          accessibilityLabel: item.accessibilityLabel,
          selected: item.name === selected,
          systemImage:
            item.name === selected ? (item.selectedSymbol ?? item.symbol) : item.symbol,
          badge: item.badge == null ? undefined : String(item.badge),
        })),
      }}
      onAction={({ nativeEvent: { id } }) => onSelect(id)}
    />
  )
}

import { useContext, useEffect } from 'react'
import { useTypography } from '../../../styling/typography/typographyContext'
import { TopNavigation, railIconSize } from '../navigation-stack/navigation-layout'
import {
  Platform,
  ScrollView,
  Text,
  useWindowDimensions,
} from '../navigation-stack/navigation-primitives'
import { SafeAreaView } from '../navigation-stack/navigation-safe-area'
import { navSpace, navRadius } from '../navigation-stack/navigation-stack.model'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import { NavigationButton } from '../navigation-bar/navigation-button'
import { listenForSearchShortcut } from '../../../runtime/ports/navigation-shortcut'
import { searchKey } from '../navigation-search-field/search-keys'
import type { NavigationSidebarProps } from './navigation-sidebar.types'
/** Sidebar content for NavigationSplitView. Row labels can wrap at accessibility sizes. */
export function NavigationSidebar({
  items,
  selected,
  onSelect,
  title,
  testID,
}: NavigationSidebarProps) {
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  const top = useContext(TopNavigation)
  const heading = useTypography('title')
  const label = useTypography('subheadline')
  const selectedLabel = useTypography('label')
  const { width, fontScale = 1 } = useWindowDimensions()
  // Once the type outgrows its icon, reclaim the nested insets before taking
  // any more space from the adjacent pane. Keep the full vertical hit area.
  const largeRail =
    Platform.OS === 'android' && selectedLabel.size * fontScale > railIconSize
  const wrapTop = top && width < selectedLabel.size * 32
  const badge = useTypography('caption')
  const searchRoute = items.find((item) => item.role === 'search')?.name
  useEffect(() => {
    if (Platform.OS !== 'web' || !searchRoute) return
    return listenForSearchShortcut(() => onSelect(searchRoute), searchKey)
  }, [onSelect, searchRoute])
  return (
    <SafeAreaView style={top ? undefined : styles.detail}>
      <ScrollView
        horizontal={top && !wrapTop}
        {...(Platform.OS === 'web' && { accessibilityRole: 'navigation' as const })}
        // Android already exposes the heading. Naming its scroll host as well
        // creates a second focus stop spanning the rail on route changes.
        accessibilityLabel={Platform.OS === 'android' ? undefined : title}
        testID={testID}
        contentContainerStyle={[
          top ? styles.topContent : styles.sidebarContent,
          largeRail && styles.largeRailContent,
          wrapTop && { flexWrap: 'wrap' },
        ]}
      >
        {title && (
          <Text
            {...heading.textProps}
            accessibilityRole="header"
            style={[
              top ? styles.topHeading : styles.heading,
              wrapTop && { flexBasis: '100%' },
              heading.style,
              { color: colors.text },
            ]}
          >
            {title}
          </Text>
        )}
        {items.map((item) => {
          const focused = item.name === selected
          const type = focused ? selectedLabel : label
          return (
            <NavigationButton
              key={item.name}
              {...(Platform.OS === 'web'
                ? {
                    render: item.render,
                    accessibilityRole:
                      item.href || item.render ? ('link' as const) : ('button' as const),
                    current: focused,
                  }
                : {
                    accessibilityRole: 'tab' as const,
                    accessibilityState: { selected: focused },
                  })}
              href={item.href || undefined}
              selected={focused}
              clipRadius={navRadius.row}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              testID={item.testID}
              onPress={() => onSelect(item.name)}
              style={[
                styles.row,
                top && styles.topItem,
                largeRail && styles.largeRailRow,
              ]}
            >
              {item.renderIcon?.({ focused, color: colors.text, size: railIconSize })}
              <Text
                {...type.textProps}
                style={[styles.label, type.style, { color: colors.text }]}
              >
                {item.label}
              </Text>
              {item.badge != null && (
                <Text
                  {...badge.textProps}
                  style={[
                    styles.badge,
                    badge.style,
                    { color: colors.card, backgroundColor: colors.text },
                  ]}
                >
                  {item.badge}
                </Text>
              )}
            </NavigationButton>
          )
        })}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = {
  detail: { flex: 1, minWidth: 0 },
  topContent: {
    flexDirection: 'row',
    flexGrow: 1,
    alignItems: 'center',
    paddingLeft: navSpace.six,
    paddingRight: navSpace.six,
    paddingTop: navSpace.oneAndHalf,
    paddingBottom: navSpace.oneAndHalf,
    gap: navSpace.oneAndHalf,
  },
  topHeading: {
    flexGrow: 1,
    marginEnd: navSpace.five,
  },
  topItem: {
    minHeight: 40,
    borderRadius: navRadius.small,
    paddingVertical: navSpace.one,
    gap: navSpace.two,
  },
  sidebarContent: { padding: navSpace.four, gap: navSpace.oneAndHalf },
  largeRailContent: { paddingHorizontal: navSpace.oneAndHalf },
  largeRailRow: {
    paddingLeft: navSpace.one,
    paddingRight: navSpace.one,
    gap: navSpace.one,
  },
  heading: {
    marginLeft: navSpace.three,
    marginRight: navSpace.three,
    marginTop: navSpace.three,
    marginBottom: navSpace.sidebarHeadingAfter,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: navSpace.three,
    borderRadius: navRadius.row,
    paddingLeft: navSpace.three,
    paddingRight: navSpace.three,
    paddingTop: navSpace.two,
    paddingBottom: navSpace.two,
  },
  label: { flex: 1 },
  badge: {
    borderRadius: navRadius.badge,
    overflow: 'hidden',
    textAlign: 'center',
    minWidth: 20,
    paddingLeft: navSpace.badgeInset,
    paddingRight: navSpace.badgeInset,
  },
} as const

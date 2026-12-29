import { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react'
import { useTypography } from '../../../styling/typography/typographyContext'
import {
  ExpandedSplit,
  NavigationDirection,
  TopNavigation,
  railIconSize,
  wideNavigationWidth,
} from '../navigation-stack/navigation-layout'
import {
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from '../navigation-stack/navigation-primitives'
import { SafeAreaInsetsContext } from '../navigation-stack/navigation-safe-area'
import { navSpace } from '../navigation-stack/navigation-stack.model'
import { useNativeNavigationTheme } from '../navigation-stack/use-native-navigation-theme'
import type { NavigationSplitViewProps } from './navigation-split-view.types'
const railDividerWidth = 1
const railMaxWidth = 232
const SplitStatusBar = createContext<((color: string) => () => void) | undefined>(
  undefined
)

/** Match the Android rail behind the status icons to the focused detail header. */
export function useNavigationStatusBarBackground(color?: string) {
  const register = useContext(SplitStatusBar)
  useLayoutEffect(() => {
    if (color) return register?.(color)
  }, [color, register])
}

export function NavigationSplitView({
  sidebar,
  children,
  minimumWidth = wideNavigationWidth,
  direction,
}: NavigationSplitViewProps) {
  const { width, fontScale = 1 } = useWindowDimensions()
  const title = useTypography('title')
  const label = useTypography('label')
  const { theme } = useNativeNavigationTheme()
  const expanded = width >= minimumWidth
  // The system draws a single foreground across the whole window. A dark
  // campaign over light navigation must carry its backdrop across the rail.
  const insets = useContext(SafeAreaInsetsContext)
  const [backgrounds, setBackgrounds] = useState<{ color: string }[]>([])
  const register = useCallback((color: string) => {
    const entry = { color }
    setBackgrounds((current) => [...current, entry])
    return () => setBackgrounds((current) => current.filter((item) => item !== entry))
  }, [])
  const androidRail = expanded && Platform.OS === 'android'
  // Keep room for five em of heading or six em of label alongside the icon.
  // The preview changes the authored size. Android applies the system scale once.
  const railInsets = (navSpace.four + navSpace.three) * 2
  const preferredWidth =
    railInsets +
    Math.max(
      title.size * fontScale * 5,
      label.size * fontScale * 6 + railIconSize + navSpace.three
    )
  const statusColor = backgrounds.at(-1)?.color
  const detail = (
    <ExpandedSplit.Provider value={expanded}>
      <NavigationDirection.Provider value={direction}>
        {children}
      </NavigationDirection.Provider>
    </ExpandedSplit.Provider>
  )
  const top = Platform.OS === 'web' && expanded && width < 1024
  return (
    <View style={[styles.columns, top && { flexDirection: 'column' }, { direction }]}>
      {expanded && (
        <View
          style={[
            top ? styles.top : styles.sidebar,
            Platform.OS === 'web'
              ? {
                  // Reserve enough inline space for an enlarged heading and its insets.
                  ...(!top &&
                    title.size * 5 + 56 > 232 && {
                      width: Math.min(width * 0.36, title.size * 5 + 56),
                      maxWidth: width * 0.36,
                    }),
                  borderTopWidth: 0,
                  borderBottomWidth: top ? 1 : 0,
                  borderLeftWidth: !top && direction === 'rtl' ? 1 : 0,
                  borderRightWidth: !top && direction !== 'rtl' ? 1 : 0,
                }
              : {
                  borderEndWidth: railDividerWidth,
                  ...(androidRail &&
                    preferredWidth > railMaxWidth && {
                      width: Math.min(width * 0.36, preferredWidth),
                      maxWidth: width * 0.36,
                    }),
                },
            {
              backgroundColor:
                Platform.OS === 'web'
                  ? `color-mix(in srgb, ${theme.colors.text} 5%, ${theme.colors.background})`
                  : theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <TopNavigation.Provider value={top}>{sidebar}</TopNavigation.Provider>
          {androidRail && statusColor && !!insets?.top && (
            <View
              pointerEvents="none"
              accessible={false}
              style={[
                styles.railStatusBar,
                { height: insets.top, backgroundColor: statusColor },
              ]}
            />
          )}
        </View>
      )}
      {/* Android slides the outgoing route past the edge of its pane. */}
      <View
        style={androidRail ? styles.androidDetail : styles.detail}
        collapsable={androidRail ? false : undefined}
      >
        <SplitStatusBar.Provider value={androidRail ? register : undefined}>
          {detail}
        </SplitStatusBar.Provider>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  columns: { flex: 1, flexDirection: 'row' },
  railStatusBar: { position: 'absolute', top: 0, start: 0, end: -railDividerWidth },
  detail: { flex: 1, minWidth: 0 },
  androidDetail: { flex: 1, minWidth: 0, overflow: 'hidden' },
  sidebar: {
    width: '22%',
    minWidth: 176,
    maxWidth: railMaxWidth,
    borderStyle: 'solid',
  },
  top: { flexShrink: 0, borderStyle: 'solid' },
})

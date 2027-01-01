import type { ComponentType, PropsWithChildren, ReactNode, MouseEvent } from 'react'
import type {
  ColorValue,
  GestureResponderEvent,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native'
import type { TabRouter } from '@thestralui/private-ui/navigation-tabs'
import { revealTab, isTabAnchor } from '@thestralui/web/overlay/navigation-focus'
import { getTabScreenOptions } from './reactNavigation'

type IconProps = React.ComponentProps<
  typeof import('expo-router/native-tabs').NativeTabs.Trigger.Icon
>
export type SFSymbol = Extract<Extract<IconProps, { sf?: unknown }>['sf'], string>

type NavigationIconRenderer = (state: {
  focused: boolean
  color: ColorValue
  size: number
}) => ReactNode
type NavigationPressEvent = GestureResponderEvent | MouseEvent<React.ComponentRef<'a'>>
type TabButtonProps = {
  children: ReactNode
  testID?: string
  role?: string
  'aria-label'?: string
  'aria-selected'?: boolean
  href?: string
  style?: StyleProp<ViewStyle>
  onPress?: (event: NavigationPressEvent) => void
  onLongPress?: (event: GestureResponderEvent) => void
}
type Host<Props = object> = ComponentType<PropsWithChildren<Props>>
type TabScene = PropsWithChildren<{ route: { isPreloaded?: boolean } }>

type TabBarProps = {
  state: { index: number; routes: readonly { key: string; name: string }[] }
  emitter: {
    emit(event: { type: 'tabPress'; target: string; canPreventDefault: true }): {
      defaultPrevented: boolean
    }
  }
  navigateToTab(key: string): void
  insets: { bottom: number }
}

/** Structural contracts for the two navigators and their direct route declarations. */
export interface ExpoTabHosts {
  Tabs: Host<{
    activityEnabled: boolean
    tabBar?: (props: TabBarProps) => ReactNode
    screenOptions: {
      headerShown: false
      animation: 'none'
    } & Partial<{
      tabBarAllowFontScaling: boolean
      tabBarStyle: StyleProp<ViewStyle>
      tabBarLabelPosition: 'below-icon'
      tabBarLabelStyle: StyleProp<TextStyle>
      tabBarBadgeStyle: StyleProp<TextStyle>
      tabBarLabel: (state: { color: ColorValue | null; children: string }) => ReactNode
      tabBarActiveTintColor: string
      tabBarInactiveTintColor: string
    }>
  }> & {
    Screen: ComponentType<{
      name: string
      options: {
        title: string
        tabBarAccessibilityLabel: string
        tabBarButtonTestID?: string
        tabBarBadge?: string | number
        tabBarItemStyle?: StyleProp<ViewStyle>
        tabBarButton?: (props: TabButtonProps) => ReactNode
        tabBarIcon?: NavigationIconRenderer
      }
    }>
  }
  NativeTabs: Host<{
    hidden: boolean
    activityEnabled: boolean
    screenLayout?: (scene: TabScene) => ReactNode
    sidebarAdaptable?: boolean
    labelStyle?: Pick<TextStyle, 'fontFamily' | 'fontSize' | 'fontWeight'>
    minimizeBehavior?: 'automatic' | 'onScrollDown' | 'onScrollUp' | 'never'
    tintColor?: string
    unstable_nativeProps: { direction?: 'rtl' | 'ltr' }
  }> & {
    BottomAccessory?: Host
    Trigger: Host<{
      name: string
      unstable_nativeProps?: {
        ios: {
          standardAppearance?: undefined
          scrollEdgeAppearance?: undefined
          role?: 'search'
          systemItem?: 'search'
          automaticallyActivatesSearch?: boolean
        }
      }
      testID?: string
      accessibilityLabel: string
    }> & {
      Label: ComponentType<{ children?: string; hidden?: boolean }>
      Icon: ComponentType<{ sf: SFSymbol | { default: SFSymbol; selected: SFSymbol } }>
      Badge: ComponentType<{ children?: string }>
    }
  }
}

export function materialSelection({
  state,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  return {
    bottomInset: insets?.bottom,
    selected: (name: string) => name === state.routes[state.index]?.name,
    select(name: string) {
      const route = state.routes.find((item) => item.name === name)
      if (!route) return
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      })
      if (!event.defaultPrevented && route !== state.routes[state.index])
        navigateToTab(route.key)
    },
  }
}

function isTabPress(
  event: React.SyntheticEvent | GestureResponderEvent
): event is NavigationPressEvent {
  return (
    'touchHistory' in event || ('button' in event && isTabAnchor(event.currentTarget))
  )
}

// Expo's native tabs preload routes to register every tab with UIKit. The router
// clears isPreloaded on the first visit and leaves it clear when switching away.
function renderVisitedTab({ route, children }: TabScene) {
  return route.isPreloaded ? null : children
}

export function createTabRouter({ Tabs, NativeTabs }: ExpoTabHosts): TabRouter {
  function routes(
    items: Parameters<TabRouter['material']>[0]['items'],
    drawn?: Parameters<TabRouter['drawn']>[0]
  ) {
    return items.map((item, index) => (
      <Tabs.Screen
        key={item.name}
        name={item.name}
        options={{
          title: item.label,
          tabBarAccessibilityLabel: item.accessibilityLabel ?? item.label,
          tabBarButtonTestID: item.testID,
          tabBarBadge: item.badge,
          ...(drawn && {
            ...(drawn.minimums && {
              tabBarItemStyle: { minWidth: drawn.minimums[index] },
            }),
            tabBarButton: (button: TabButtonProps) =>
              drawn.renderButton({
                children: button.children,
                testID: button.testID,
                role: button.role,
                label: button['aria-label'],
                selected: button['aria-selected'],
                href: button.href,
                style: button.style,
                reveal: revealTab,
                onPress(event) {
                  if (isTabPress(event)) button.onPress?.(event)
                },
                onLongPress: button.onLongPress,
              }),
            tabBarIcon:
              item.renderIcon &&
              ((state: Parameters<NavigationIconRenderer>[0]) =>
                drawn.renderIcon(item, state)),
          }),
        }}
      />
    ))
  }
  return {
    material({ items, hidden, renderBar }) {
      // Prevent the JS fallback bar even while the material bar is hidden.
      return (
        <Tabs
          activityEnabled
          tabBar={hidden ? () => null : (props) => renderBar(materialSelection(props))}
          screenOptions={{ headerShown: false, animation: 'none' }}
        >
          {routes(items)}
        </Tabs>
      )
    },
    drawn(options) {
      const palette = getTabScreenOptions(options.theme)
      return (
        <Tabs
          activityEnabled
          tabBar={options.hidden ? () => null : undefined}
          screenOptions={{
            ...palette,
            headerShown: false,
            animation: 'none',
            tabBarAllowFontScaling: true,
            tabBarActiveTintColor: options.activeColor,
            tabBarInactiveTintColor: options.inactiveColor,
            tabBarLabelPosition: 'below-icon',
            ...(options.iconStyle && { tabBarIconStyle: options.iconStyle }),
            tabBarLabelStyle: options.captionStyle,
            ...(options.minimumWidth !== undefined && {
              tabBarItemStyle: { minWidth: options.minimumWidth },
            }),
            tabBarBadgeStyle: options.captionStyle,
            tabBarLabel: ({ color, children }) => options.renderLabel(children, color),
            tabBarStyle: [palette.tabBarStyle, options.barStyle],
          }}
        >
          {routes(options.items, options)}
        </Tabs>
      )
    },
    system({
      items,
      hidden,
      lazy,
      expanded,
      tablet,
      accessory,
      liquidGlassActive,
      selectedTintColor,
      minimizeBehavior,
      direction,
      iconOnly,
    }) {
      const BottomAccessory = liquidGlassActive && NativeTabs.BottomAccessory
      return (
        <NativeTabs
          hidden={hidden}
          activityEnabled
          screenLayout={lazy ? renderVisitedTab : undefined}
          sidebarAdaptable={tablet ? !expanded : undefined}
          minimizeBehavior={liquidGlassActive ? minimizeBehavior : undefined}
          tintColor={selectedTintColor}
          unstable_nativeProps={{ direction }}
        >
          {accessory && BottomAccessory && <BottomAccessory>{accessory}</BottomAccessory>}
          {items.map((item) => (
            <NativeTabs.Trigger
              key={item.name}
              name={item.name}
              accessibilityLabel={item.accessibilityLabel ?? item.label}
              unstable_nativeProps={{
                ios: {
                  // Expo otherwise supplies a transparent scroll-edge appearance even
                  // for an unstyled route. Let UIKit choose the edge and the shadow.
                  ...(selectedTintColor == null && {
                    standardAppearance: undefined,
                    scrollEdgeAppearance: undefined,
                  }),
                  ...(liquidGlassActive &&
                    item.role && {
                      role: item.role,
                      systemItem: item.role,
                      automaticallyActivatesSearch: true,
                    }),
                },
              }}
              testID={item.testID}
            >
              <NativeTabs.Trigger.Label hidden={iconOnly}>
                {item.label}
              </NativeTabs.Trigger.Label>
              {!!item.symbol && (
                <NativeTabs.Trigger.Icon
                  sf={
                    item.selectedSymbol
                      ? {
                          default: item.symbol as SFSymbol,
                          selected: item.selectedSymbol as SFSymbol,
                        }
                      : (item.symbol as SFSymbol)
                  }
                />
              )}
              {item.badge != null && (
                <NativeTabs.Trigger.Badge>{String(item.badge)}</NativeTabs.Trigger.Badge>
              )}
            </NativeTabs.Trigger>
          ))}
        </NativeTabs>
      )
    },
  }
}

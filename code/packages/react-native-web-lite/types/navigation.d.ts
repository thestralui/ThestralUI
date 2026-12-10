import type { ForwardRefExoticComponent, RefAttributes } from 'react'
import type { StackNonStyleProps } from '@thestralui/web'
import type { TextProps } from '../src/Text/types'
import type { TextInputProps } from '../src/TextInput/types'
import type { ViewProps } from '../src/View/types'
import type { ScrollViewRef } from '../src/ScrollView/types'
import type { LayoutEvent, PlatformMethods } from '../src/types'

type Host<Props, Instance = HTMLElement & PlatformMethods> = ForwardRefExoticComponent<
  Props & RefAttributes<Instance>
>

type ScrollMetrics = { width: number; height: number }
type ScrollProps = Omit<ViewProps, 'onScroll'> & {
  keyboardShouldPersistTaps?: 'handled'
  contentInsetAdjustmentBehavior?: 'never'
  automaticallyAdjustContentInsets?: boolean
  horizontal?: boolean
  contentContainerStyle?: ViewProps['style']
  onContentSizeChange?: (width: number, height: number) => void
  onScroll?: (event: {
    nativeEvent: {
      contentOffset: { x: number; y: number }
      contentSize: ScrollMetrics
      layoutMeasurement: ScrollMetrics
    }
  }) => void
  onLayout?: (event: LayoutEvent) => void
  scrollEventThrottle?: number
  showsHorizontalScrollIndicator?: boolean
  stickyHeaderIndices?: readonly number[]
}

type PressProps = Omit<ViewProps, 'children' | 'style'> & {
  children?: import('react').ReactNode
  style?:
    | ViewProps['style']
    | ((state: {
        pressed: boolean
        hovered: boolean
        focused: boolean
      }) => ViewProps['style'])
  disabled?: boolean | null
  onPress?: (event: import('react').SyntheticEvent<HTMLElement>) => void
  onPressIn?: StackNonStyleProps['onPressIn']
  onLongPress?: StackNonStyleProps['onLongPress']
  onHoverIn?: () => void
  onHoverOut?: () => void
}

export declare const navigation: {
  readonly I18nManager: { readonly isRTL: boolean }
  readonly normalizeColor: (color: number) => string | void
  readonly Platform: {
    readonly OS: string
    readonly isPad?: boolean
    readonly Version?: number | string
  }
  readonly StyleSheet: typeof import('@thestralui/react-native-web-internals').StyleSheet
  readonly Pressable: Host<PressProps, HTMLElement>
  readonly ScrollView: Host<ScrollProps, ScrollViewRef>
  readonly Text: Host<TextProps>
  readonly TextInput: Host<TextInputProps>
  readonly View: Host<
    ViewProps & {
      collapsable?: boolean
      accessible?: boolean
      importantForAccessibility?: 'auto' | 'no-hide-descendants'
    }
  >
  readonly useWindowDimensions: () => {
    width: number
    height: number
    scale: number
    fontScale: number
  }
}

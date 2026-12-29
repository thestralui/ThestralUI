import type {
  ComponentRef,
  MouseEventHandler,
  ForwardRefExoticComponent,
  ReactNode,
  RefAttributes,
  SyntheticEvent,
} from 'react'
import type { WindowSize } from '@thestralui/contracts/environment/viewport'
import type { StackNonStyleProps, ThestralUIElementMethods } from '../types/types'
import type {
  ViewProps,
  ScrollViewInstance,
  ScrollViewProps,
  TextProps,
} from '../types/native'
import type { TextInputProps } from '../types/native/legacy'

type SearchInputProps = Omit<TextInputProps, 'returnKeyType'> & {
  returnKeyType?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send'
}

type ElementHost = ComponentRef<'span'>
type Host<
  Props,
  Instance = ElementHost & ThestralUIElementMethods,
> = ForwardRefExoticComponent<Props & RefAttributes<Instance>>

type PressProps = Omit<ViewProps, 'children' | 'style' | 'onClickCapture'> & {
  children?: ReactNode
  style?:
    | ViewProps['style']
    | ((state: {
        pressed: boolean
        hovered: boolean
        focused: boolean
      }) => ViewProps['style'])
  disabled?: boolean | null
  onPress?: (event: SyntheticEvent<ElementHost>) => void
  onClickCapture?: MouseEventHandler<ElementHost>
  onPressIn?: StackNonStyleProps['onPressIn']
  onLongPress?: StackNonStyleProps['onLongPress']
  onHoverIn?(): void
  onHoverOut?(): void
}

export let navigation: {
  readonly I18nManager: { readonly isRTL: boolean }
  readonly normalizeColor: (color: number) => string | void
  readonly Platform: {
    readonly OS: string
    readonly isPad?: boolean
    readonly Version?: number | string
  }
  readonly StyleSheet: {
    hairlineWidth: number
    create<const T extends { [K in keyof T]: object | null | undefined }>(styles: T): T
    flatten<Style>(style: Style): Style
  }
  readonly Pressable: Host<PressProps, ElementHost>
  readonly ScrollView: Host<ScrollViewProps, ScrollViewInstance>
  readonly Text: Host<TextProps>
  readonly TextInput: Host<SearchInputProps>
  readonly View: Host<ViewProps>
  readonly useWindowDimensions: () => WindowSize
}

export let I18nManager: (typeof navigation)['I18nManager']
export let Platform: (typeof navigation)['Platform']
export let ScrollView: (typeof navigation)['ScrollView']
export let StyleSheet: (typeof navigation)['StyleSheet']
export let TextInput: (typeof navigation)['TextInput']
export let View: (typeof navigation)['View']
export let useWindowDimensions: (typeof navigation)['useWindowDimensions']

export function bindStylingPortsWebNavigation(host: { navigation: typeof navigation }) {
  ;({ navigation } = host)
  ;({
    I18nManager,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    View,
    useWindowDimensions,
  } = navigation)
}

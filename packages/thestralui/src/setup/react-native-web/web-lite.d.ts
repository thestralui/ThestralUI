// The lite package ships JavaScript at its root. Describe just the hosts
// used by this adapter here, keeping these declarations local to its build.
declare module '@thestralui/web/react-native-compat/index' {
  import type { FunctionComponent, KeyboardEventHandler } from 'react'
  import type { ViewProps } from '@thestralui/ui/styling/types/native/index'

  export const PanResponder: {
    create(
      options: import('@thestralui/web/input/pan/index').PanResponderConfig
    ): {
      panHandlers: import('@thestralui/ui/styling/types/native/index').GestureResponderHandlers & {
        onClickCapture(event: React.SyntheticEvent): void
      }
      getInteractionHandle(): number | null
    }
  }
  export const Animated: typeof import('./index').Animated
  export const Keyboard: typeof import('./index').Keyboard
  export const Linking: typeof import('./index').Linking
  export const StyleSheet: Omit<typeof import('./index').StyleSheet, 'compose'> &
    ((
      styles: unknown,
      options?: { writingDirection: 'ltr' | 'rtl' }
    ) => [string, Record<string, unknown> | null])
  type Controls = typeof import('@thestralui/web/system-ui/controls')
  type Host<Name extends keyof Controls> = Parameters<Controls[Name]>[0]

  export const ScrollView: FunctionComponent<Host<'ScrollView'>>
  export const Image: FunctionComponent<Host<'Image'>>
  export const TextInput: FunctionComponent<Host<'TextInput'>>
  export const ActivityIndicator: FunctionComponent<Host<'ActivityIndicator'>>
  export const View: FunctionComponent<Pick<ViewProps, 'style'>>
  export const Pressable: FunctionComponent<
    Host<'Pressable'> & {
      accessibilityChecked?: boolean
      onKeyDown?: KeyboardEventHandler<HTMLElement>
    }
  >
}

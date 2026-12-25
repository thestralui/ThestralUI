// The lite package ships JavaScript at its root. Describe just the hosts
// used by this adapter here, keeping these declarations local to its build.
declare module '@thestralui/react-native-web-lite' {
  import type { FunctionComponent, KeyboardEventHandler } from 'react'
  import type { ViewProps } from '@thestralui/react-native-types'

  type Controls = typeof import('./Controls')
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

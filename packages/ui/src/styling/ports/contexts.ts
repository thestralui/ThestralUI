import { createContext, type ComponentType, type PropsWithChildren } from 'react'
import type {
  SafeAreaFrame,
  SafeAreaInsets,
} from '@thestralui/contracts/environment/insets'
import type { StyleProp, ViewStyle } from '../types/native'

type SafeAreaProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>
  edges?: readonly (keyof SafeAreaInsets)[]
}>

export let SafeAreaInsetsContext = createContext<SafeAreaInsets | null>(null)
export let SafeAreaFrameContext = createContext<SafeAreaFrame | null>(null)
export let SafeAreaProvider: ComponentType<SafeAreaProps>
export let SafeAreaView: ComponentType<SafeAreaProps>

export function bindContexts(
  host:
    | {
        SafeAreaInsetsContext: typeof SafeAreaInsetsContext
        SafeAreaFrameContext: typeof SafeAreaFrameContext
        SafeAreaProvider: typeof SafeAreaProvider
        SafeAreaView: typeof SafeAreaView
      }
    | undefined
) {
  if (host) {
    ;({ SafeAreaInsetsContext, SafeAreaFrameContext, SafeAreaProvider, SafeAreaView } =
      host)
  }
}

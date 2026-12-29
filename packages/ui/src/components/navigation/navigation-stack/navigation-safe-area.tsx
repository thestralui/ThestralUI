import { createContext, type CSSProperties, type PropsWithChildren } from 'react'
import type { SafeAreaInsets as EdgeInsets } from '../../../../../contracts/src/environment/insets'
import type { StyleProp, ViewStyle } from '../../../styling/ports/native-host'
import { StyleSheet } from './navigation-primitives'

type Edge = keyof EdgeInsets

// The browser resolves the physical screen edges without waiting for a measurement.
export const SafeAreaInsetsContext = createContext<EdgeInsets | null>(null)
export function SafeAreaProvider({
  children,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return children
}
export function SafeAreaView({
  edges = ['top', 'right', 'bottom', 'left'],
  children,
  style,
}: PropsWithChildren<{ edges?: readonly Edge[]; style?: StyleProp<ViewStyle> }>) {
  const inset = (edge: Edge) =>
    edges.includes(edge) ? `env(safe-area-inset-${edge}, 0px)` : undefined
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        minHeight: 0,
        borderStyle: 'solid',
        borderWidth: 0,
        ...(StyleSheet.flatten(style) as CSSProperties),
        paddingTop: inset('top'),
        paddingRight: inset('right'),
        paddingBottom: inset('bottom'),
        paddingLeft: inset('left'),
      }}
    >
      {children}
    </div>
  )
}

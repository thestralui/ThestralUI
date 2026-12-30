import { htmlTemplates } from '../../../styling/html/htmlHosts'
const HostDiv = htmlTemplates.div.type

import type { CSSProperties, PropsWithChildren } from 'react'
import { isWeb } from '../../../runtime/environment'
import * as safeArea from '../../../styling/ports/contexts'
export { SafeAreaInsetsContext } from '../../../styling/ports/contexts'
import type { SafeAreaInsets as EdgeInsets } from '@thestralui/contracts/environment/insets'
import type { StyleProp, ViewStyle } from '../../../styling/ports/native-host'
import { StyleSheet } from './navigation-primitives'

type Edge = keyof EdgeInsets

// The browser resolves the physical screen edges without waiting for a measurement.
export function SafeAreaProvider(
  props: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>
) {
  return isWeb ? props.children : <safeArea.SafeAreaProvider {...props} />
}
export function SafeAreaView({
  edges = ['top', 'right', 'bottom', 'left'],
  children,
  style,
}: PropsWithChildren<{ edges?: readonly Edge[]; style?: StyleProp<ViewStyle> }>) {
  if (!isWeb) {
    return (
      <safeArea.SafeAreaView edges={edges} style={style}>
        {children}
      </safeArea.SafeAreaView>
    )
  }
  const inset = (edge: Edge) =>
    edges.includes(edge) ? `env(safe-area-inset-${edge}, 0px)` : undefined
  return (
    <HostDiv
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
    </HostDiv>
  )
}

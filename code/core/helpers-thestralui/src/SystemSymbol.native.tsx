import type { ComponentType } from 'react'
import { Platform } from 'react-native'
import type { SystemSymbolProps } from './systemSymbolTypes'

let SymbolHost: ComponentType<any> | undefined
if (Platform.OS === 'ios' && (globalThis as any).expo?.modules?.ThestralAppearance) {
  try {
    SymbolHost = require('expo-modules-core').requireNativeViewManager(
      'ThestralAppearance',
      'SystemSymbolView'
    )
  } catch {
    // Existing app binaries can use the supplied icon.
  }
}

export function SystemSymbol({
  name,
  size,
  color,
  weight,
  effect,
  trigger,
  children,
  testID,
}: SystemSymbolProps & { testID?: string }) {
  if (!SymbolHost) return <>{children}</>
  return (
    <SymbolHost
      testID={testID}
      symbolName={name}
      pointSize={size}
      ink={color}
      weight={weight}
      effect={effect}
      trigger={trigger == null ? undefined : String(trigger)}
      accessible={false}
      accessibilityElementsHidden
      pointerEvents="none"
      style={{ width: size, height: size }}
    />
  )
}

import { nativeControlView } from '@thestralui/native'
import { getNativeCapabilities } from '@thestralui/web'
import { processColor } from 'react-native'
import type { SystemSymbolProps } from './systemSymbolTypes'

const SymbolHost = nativeControlView('SystemSymbol')

export function SystemSymbol({
  name,
  size,
  color,
  weight,
  effect,
  trigger,
  testID,
  fitToFrame,
}: SystemSymbolProps & { testID?: string; fitToFrame?: boolean }) {
  const android = getNativeCapabilities().platform === 'android'
  return (
    <SymbolHost
      testID={testID}
      symbolName={name}
      pointSize={size}
      {...(fitToFrame && { fitToFrame })}
      ink={android && typeof color === 'string' ? processColor(color) : color}
      weight={weight}
      effect={effect}
      trigger={trigger == null ? undefined : String(trigger)}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: size, height: size }}
    />
  )
}

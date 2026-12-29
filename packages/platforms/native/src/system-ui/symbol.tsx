import type { ComponentType } from 'react'

type SymbolProps = {
  name: string
  size: number
  color?: string | object
  weight?: string
  effect?: string
  trigger?: string | number | boolean
  testID?: string
  fitToFrame?: boolean
}

export function renderSystemSymbol(
  SymbolHost: ComponentType<Record<string, unknown>>,
  android: boolean,
  processColor: (value: string) => unknown,
  { name, size, color, weight, effect, trigger, testID, fitToFrame }: SymbolProps
) {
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

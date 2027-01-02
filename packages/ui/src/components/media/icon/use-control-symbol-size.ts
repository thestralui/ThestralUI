import { useContext } from 'react'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { isWeb } from '../../../runtime/environment'
import { TypographyContext } from '../../../styling/typography/typographyOptions'
import { typographyMetrics } from '../../../styling/typography/typographyTokens'
import type { ControlSymbolProps } from './control-symbol-types'

// Keep the marker on the component itself, out of props and spread copies.
export function markControlSymbol<T extends object>(component: T): T {
  return Object.defineProperty(component, Symbol.for('thestralui.controlSymbol'), {
    value: true,
  })
}

// Browsers apply the user's root text size through rem. Native symbol views
// and drawn geometry use layout points, so apply the device preference here.
const useDimensions = isWeb ? () => ({ fontScale: 1 }) : useWindowDimensions

export function useControlSymbolSize({
  size,
  baseSize = 16,
}: Pick<ControlSymbolProps, 'size' | 'baseSize'>) {
  const options = useContext(TypographyContext)
  const { fontScale } = useDimensions()
  if (size !== undefined) return size
  const { scale = 1 } = options
  const authored =
    typeof baseSize === 'number'
      ? baseSize * (Number.isFinite(scale) && scale > 0 ? scale : 1)
      : typographyMetrics(baseSize, options).authoredSize
  // Even at the largest Dynamic Type setting, keep a 20-point mark inside
  // a 44-point touch target with room on either side.
  return authored * Math.min(2, fontScale || 1)
}

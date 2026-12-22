import { controlText } from '@thestralui/native'
import type { TooltipSimpleProps } from './TooltipSimple'
import { Tooltip } from './Tooltip.native'
export function TooltipSimple({ children, disabled, label }: TooltipSimpleProps) {
  if (disabled || !label) return <>{children}</>
  return <Tooltip.Trigger aria-label={controlText(label)}>{children}</Tooltip.Trigger>
}

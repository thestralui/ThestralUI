import type { TooltipSimpleProps } from './TooltipSimple'
import { Tooltip } from './Tooltip.native'
export function TooltipSimple({
  children,
  disabled,
  label,
  ...props
}: TooltipSimpleProps) {
  return (
    <Tooltip {...props}>
      <Tooltip.Trigger>{children}</Tooltip.Trigger>
      <Tooltip.Content>{disabled ? null : label}</Tooltip.Content>
    </Tooltip>
  )
}

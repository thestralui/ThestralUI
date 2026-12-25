import type { TooltipSimpleProps } from './TooltipSimple'
import { Tooltip } from './Tooltip.native'
export function TooltipSimple({
  children,
  disabled,
  label,
  ...props
}: TooltipSimpleProps) {
  if (disabled || label == null || label === false || label === '') return <>{children}</>
  return (
    <Tooltip {...props}>
      <Tooltip.Trigger>{children}</Tooltip.Trigger>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  )
}

import { GlassButton } from './GlassButton'
import type { SystemFilterChipProps } from './SystemFilterChip'
export type { SystemFilterChipProps } from './SystemFilterChip'

/** A compact filter capsule with the standard button hit target and native menu support. */
export function SystemFilterChip({
  disclosure,
  systemImage,
  compactHeight,
  ...props
}: SystemFilterChipProps) {
  return (
    <GlassButton
      filterChip
      shape="capsule"
      compactHeight={compactHeight}
      {...props}
      leadingSystemImage={disclosure ? systemImage : undefined}
      systemImage={disclosure ? 'chevron.down' : systemImage}
      imagePlacement={disclosure ? 'trailing' : 'leading'}
    />
  )
}

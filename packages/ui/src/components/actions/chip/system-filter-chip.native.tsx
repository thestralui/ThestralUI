import { GlassButton } from '../button/glass-button'
import type { SystemFilterChipProps } from './system-filter-chip'
export type { SystemFilterChipProps } from './system-filter-chip'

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

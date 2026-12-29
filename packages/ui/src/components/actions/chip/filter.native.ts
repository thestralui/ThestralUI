import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { SystemFilterChip } from '../button/system-filter-chip'
import type { ChipProps } from './chip.parts'

export function getFilter(native: ChipProps['native']) {
  return shouldRenderNativePlatform(native) ? SystemFilterChip : undefined
}

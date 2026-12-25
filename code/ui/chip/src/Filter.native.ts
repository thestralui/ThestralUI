import { shouldRenderNativePlatform } from '@thestralui/core'
import { SystemFilterChip } from '@thestralui/glass/action'
import type { ChipProps } from './Chip'

export function getFilter(native: ChipProps['native']) {
  return shouldRenderNativePlatform(native) ? SystemFilterChip : undefined
}

import type { FontSizeTokens, FontTokens } from '../types/types'
export function getFontSize(
  size: FontSizeTokens | true | null | undefined,
  options?: { relativeSize?: number; font?: FontTokens }
): number

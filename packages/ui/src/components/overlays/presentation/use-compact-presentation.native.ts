import { Platform, useWindowDimensions } from '../../../styling/ports/native-host'

// Android and UIKit choose the presentation using their own window traits.
export function useCompactPresentation() {
  return false
}

export function useMenuSymbolSize(size: number) {
  // Labels scale in sp, while symbols are measured in dp. Leave room for a
  // wrapped title even when the user requests the largest type.
  const { fontScale } = useWindowDimensions()
  return Platform.OS === 'android' ? Math.min(32, Math.max(14, size * fontScale)) : 14
}

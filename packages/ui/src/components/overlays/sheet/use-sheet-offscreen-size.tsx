import type { SheetContextValue } from './use-sheet-provider-props'

export const useSheetOffscreenSize = (context: SheetContextValue) => {
  if (context.onlyShowContainer) return 0
  const { snapPoints, position, screenSize, snapPointsMode } = context
  if (snapPointsMode === 'fit') return 0

  const max = snapPoints[0]
  const current = snapPoints[position] ?? 0
  if (snapPointsMode === 'constant') return Number(max) - Number(current)
  if (snapPointsMode === 'percent') {
    return (Number(max) / 100 - Number(current) / 100) * screenSize
  }

  if (max === 'fit') return 0
  const mixedSize = (point: string | number) =>
    typeof point === 'string' ? (Number(point.slice(0, -1)) / 100) * screenSize : point
  const hidden = mixedSize(max) - mixedSize(current)
  return Number.isNaN(hidden) ? 0 : hidden
}

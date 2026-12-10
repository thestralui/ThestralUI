import { useWindowDimensions } from '@thestralui/use-window-dimensions'

export function useCompactPresentation() {
  const { width } = useWindowDimensions()
  return width > 0 && width < 640
}

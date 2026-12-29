export function initialLargeText(accessibilityTextScale: number): boolean
export function observeLargeText(
  publish: (large: boolean) => void,
  accessibilityTextScale: number
): () => void

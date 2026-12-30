export let initialLargeText: (accessibilityTextScale: number) => boolean

export let observeLargeText: (
  publish: (large: boolean) => void,
  accessibilityTextScale: number
) => () => void

export function bindObserveLargeText(host: {
  initialLargeText: typeof initialLargeText
  observeLargeText: typeof observeLargeText
}) {
  ;({ initialLargeText, observeLargeText } = host)
}

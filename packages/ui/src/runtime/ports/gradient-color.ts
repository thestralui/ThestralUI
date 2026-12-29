export let supportsGradientColor: (color: string) => boolean | undefined

export function bindGradientColor(host: {
  supportsGradientColor: typeof supportsGradientColor
}) {
  ;({ supportsGradientColor } = host)
}

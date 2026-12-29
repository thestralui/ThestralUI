export let resolveNativeSourceSet: (
  props: Record<string, unknown>,
  isAndroid: boolean,
  pixelRatio: () => number
) => void

export function bindImageSources(host: {
  resolveNativeSourceSet: typeof resolveNativeSourceSet
}) {
  ;({ resolveNativeSourceSet } = host)
}

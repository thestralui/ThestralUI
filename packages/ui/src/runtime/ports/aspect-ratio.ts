export let supportsRatio: () => boolean

export function bindAspectRatio(host: { supportsRatio: typeof supportsRatio }) {
  ;({ supportsRatio } = host)
}

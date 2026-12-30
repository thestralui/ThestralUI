export let afterNextPaint: (run: () => void) => () => void

export function bindAfterPaint(host: { afterNextPaint: typeof afterNextPaint }) {
  ;({ afterNextPaint } = host)
}

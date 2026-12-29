export let observeClippedText: (host: unknown) => (() => void) | undefined

export function bindClippedText(host: { observeClippedText: typeof observeClippedText }) {
  ;({ observeClippedText } = host)
}

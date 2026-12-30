export let requestReaderFocus: <Host>(
  node: Host,
  material:
    | {
        requestReaderFocus(tag: number): Promise<void>
      }
    | undefined,
  findNodeHandle: (node: Host) => number | null | undefined,
  sendAccessibilityEvent: (node: Host, event: 'focus') => void
) => void

export function bindReaderFocus(host: { requestReaderFocus: typeof requestReaderFocus }) {
  ;({ requestReaderFocus } = host)
}

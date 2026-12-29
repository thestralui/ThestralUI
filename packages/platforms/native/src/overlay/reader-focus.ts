export function requestReaderFocus<Host>(
  node: Host,
  material: { requestReaderFocus(tag: number): Promise<void> } | undefined,
  findNodeHandle: (node: Host) => number | null | undefined,
  sendAccessibilityEvent: (node: Host, event: 'focus') => void
) {
  if (!material?.requestReaderFocus) {
    sendAccessibilityEvent(node, 'focus')
    return
  }
  const tag = findNodeHandle(node)
  if (tag == null) return
  // The target may have unmounted between layout and native tag resolution.
  void material.requestReaderFocus(tag).catch(() => {})
}

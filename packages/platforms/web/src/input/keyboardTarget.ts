export type TargetKey = {
  key: string
  focusedTag: number
  shiftKey?: boolean
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  repeat?: boolean
}

// Browser hosts already receive DOM keyboard events.
export function useKeyboardTarget(
  _host: unknown,
  _axis: string,
  _observe: boolean,
  _onKey: (event: TargetKey) => void
): () => void {
  return () => {}
}

// Dialog, commands, focus, accordion and slider listen through web or native input.
export type TargetKey = {
  key: string
  focusedTag: number
  shiftKey?: boolean
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
  repeat?: boolean
}

export interface HardwareKeys {
  onBackPress(listener: () => boolean): () => void
  onEscape(
    listener: (event: { defaultPrevented: boolean; preventDefault(): void }) => void
  ): () => void
  onShortcut(listener: (key: string, shift: boolean) => boolean): () => void
  /** The returned callback requests focus for the current binding. */
  useKeyboardTarget(
    host: unknown,
    axis: string,
    observe: boolean,
    onKey: (event: TargetKey) => void
  ): () => void
}

type Measurement = { x: number; y: number; width: number; height: number }
type Anchor = {
  measureInWindow(
    read: (x: number, y: number, width: number, height: number) => void
  ): void
}

type WindowHost = {
  Keyboard: {
    metrics?(): { screenY: number } | null | undefined
    addListener(
      event: 'keyboardDidShow' | 'keyboardDidChangeFrame' | 'keyboardDidHide',
      notify: () => void
    ): { remove(): void }
  }
  Platform: { OS: string }
  StatusBar: { currentHeight?: number | null }
}

export function createAnchorObserver(
  native: WindowHost,
  requestFrame: (callback: () => void) => number,
  cancelFrame: (frame: number) => void
) {
  const statusHeight = () =>
    native.Platform.OS === 'android' ? (native.StatusBar.currentHeight ?? 0) : 0

  function watchKeyboard(update: () => void, setOpen: (open: boolean) => void) {
    const show = native.Keyboard.addListener('keyboardDidShow', () => setOpen(true))
    const frame = native.Keyboard.addListener('keyboardDidChangeFrame', update)
    const hide = native.Keyboard.addListener('keyboardDidHide', () => setOpen(false))
    return () => {
      show.remove()
      hide.remove()
      frame.remove()
    }
  }

  function measureOverlay(root: Anchor) {
    return new Promise<Measurement>((resolve) => {
      root.measureInWindow((x, y, width, height) => {
        // Use the same status-bar adjustment as the positioning engine.
        resolve({ x, y: y + statusHeight(), width, height })
      })
    })
  }

  function relativePosition(element: unknown, x: number, y: number) {
    // Fabric exposes parentElement for inline content.
    const parent = (element as { parentElement?: Partial<Anchor> }).parentElement
    if (!parent?.measureInWindow) return {}
    return new Promise<{ x: number; y: number }>((resolve) => {
      parent.measureInWindow!((left, top) => {
        resolve({ x: x - left, y: y - top - statusHeight() })
      })
    })
  }

  function observeAnchor(reference: unknown, update: () => void) {
    if (!reference || typeof reference !== 'object' || !('measureInWindow' in reference))
      return
    const anchor = reference as Anchor
    let frame = 0,
      disposed = false
    let last: string | undefined
    // Native scroll events belong to an ancestor, which can live outside
    // the current tree. Observe the anchor only while the panel is open.
    function sample() {
      if (disposed) return
      anchor.measureInWindow((x, y, width, height) => {
        if (disposed) return
        const position = [x, y, width, height].join(',')
        if (last !== undefined && last !== position) update()
        last = position
        frame = requestFrame(sample)
      })
    }
    frame = requestFrame(sample)
    return () => {
      disposed = true
      cancelFrame(frame)
    }
  }

  return {
    watchKeyboard,
    keyboardTop: () => native.Keyboard.metrics?.()?.screenY ?? Infinity,
    measureOverlay,
    relativePosition,
    observeAnchor,
  }
}

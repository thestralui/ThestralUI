type WindowHost = {
  measureInWindow(
    read: (x: number, y: number, width: number, height: number) => void
  ): void
}

// An inline viewport already excludes a tab bar. A root portal must add
// the distance from the bottom of that viewport to the edge of the window.
export function measureToastInset(
  host: { current: WindowHost | null },
  generation: { current: number },
  portalToRoot: boolean | undefined,
  bottom: number,
  windowHeight: () => number,
  onInset: (inset: number) => void
) {
  const current = ++generation.current
  if (!portalToRoot) {
    onInset(bottom)
    return
  }
  host.current?.measureInWindow((_x, y, _width, height) => {
    if (host.current && current === generation.current && height > 0) {
      const outside = Math.max(0, windowHeight() - y - height)
      onInset(outside + bottom)
    }
  })
}

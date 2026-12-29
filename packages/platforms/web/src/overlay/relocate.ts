// A state-preserving DOM move is only available between connected nodes.
// Appending drops focus, so restore it without scrolling on older engines.
export function createRelocator<Host extends ParentNode & ChildNode & HTMLOrSVGElement>(
  isHost: (node: unknown) => node is Host
): (source: unknown, destination: unknown) => void | (() => void) {
  function move(host: Host, target: Host) {
    const active = host.ownerDocument?.activeElement
    const restore = isHost(active) && host.contains(active)
    if (
      typeof target.moveBefore === 'function' &&
      host.isConnected &&
      target.isConnected
    ) {
      target.moveBefore(host, null)
    } else {
      target.appendChild(host)
      if (restore) active.focus({ preventScroll: true })
    }
  }

  return (source, target) => {
    if (!isHost(source) || !isHost(target)) return
    const host = source.firstElementChild
    if (!isHost(host)) return
    move(host, target)
    return () => move(host, source)
  }
}

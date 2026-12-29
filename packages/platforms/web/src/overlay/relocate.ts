// A state-preserving DOM move is only available between connected nodes.
// Appending drops focus, so restore it without scrolling on older engines.
type Host = NonNullable<ParentNode['parentElement']>

function isHost(value: unknown): value is Host {
  const view = (value as Host | null)?.ownerDocument?.defaultView
  return !!view && value instanceof view.HTMLElement
}

function move(host: Host, target: Host) {
  const active = host.ownerDocument?.activeElement
  const restore = isHost(active) && host.contains(active)
  if (typeof target.moveBefore === 'function' && host.isConnected && target.isConnected) {
    target.moveBefore(host, null)
  } else {
    target.appendChild(host)
    if (restore) active.focus({ preventScroll: true })
  }
}

export function relocate(source: unknown, target: unknown) {
  if (!isHost(source) || !isHost(target)) return
  const host = source.firstElementChild
  if (!isHost(host)) return
  move(host, target)
  return () => move(host, source)
}

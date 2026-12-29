// Native onLayout is local to the immediate parent and excludes transforms.
// Fabric exposes both hosts in one transformed coordinate system.
type NativeBounds = { x: number; y: number; width: number; height: number }
type NativeView = { getBoundingClientRect(): NativeBounds }

function measured(host: unknown): host is NativeView {
  return !!host && typeof host === 'object' && 'getBoundingClientRect' in host
}

export function nativeTabBounds(tab: unknown, list: unknown) {
  if (!measured(tab) || !measured(list)) return
  const origin = list.getBoundingClientRect()
  const { x, y, width, height } = tab.getBoundingClientRect()
  if (!origin.width || !origin.height || !width || !height) return
  return { x: x - origin.x, y: y - origin.y, width, height }
}

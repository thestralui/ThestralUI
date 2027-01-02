export function drawerWidth(width: number, viewport: number, large: boolean) {
  const preferred = Number.isFinite(width) && width > 0 ? width : 320
  return large ? viewport : Math.min(preferred, Math.max(0, viewport - 48))
}

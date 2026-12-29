export function documentDirection(page = typeof document === 'undefined' ? undefined : document): 'rtl' | 'ltr' {
  return page?.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
}
export function elementDirection(node: unknown) {
  if (!node || typeof node !== 'object' || !('ownerDocument' in node)) return
  const view = (node as HTMLDivElement).ownerDocument?.defaultView
  if (!view || !(node instanceof view.HTMLElement)) return
  const dir =
    view.getComputedStyle(node).direction || node.closest('[dir]')?.getAttribute('dir')
  return dir === 'rtl' ? 'rtl' : 'ltr'
}

import { getBrowserWindow } from './browserMedia'
export function documentDirection(): 'rtl' | 'ltr' {
  return getBrowserWindow()?.document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'
}
export function elementDirection(node: unknown) {
  if (!node || typeof node !== 'object' || !('ownerDocument' in node)) return
  const view = (node as HTMLDivElement).ownerDocument?.defaultView
  if (!view || !(node instanceof view.HTMLElement)) return
  const dir =
    view.getComputedStyle(node).direction || node.closest('[dir]')?.getAttribute('dir')
  return dir === 'rtl' ? 'rtl' : 'ltr'
}

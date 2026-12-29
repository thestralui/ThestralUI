import { getBrowserWindow } from '../environment/browserMedia'
import type { Backdrop } from '../../../../contracts/src/system-ui/effects'

// Two passes preserve backdrop alpha in Firefox with the same total blur variance.
const regularPass = `blur(${24 / Math.SQRT2}px)`
export const regularBlur = `${regularPass} ${regularPass} saturate(1.4)`
export const clearBlur = 'blur(8px) saturate(1.25)'
const regularQuery = `(backdrop-filter: ${regularBlur}) or (-webkit-backdrop-filter: ${regularBlur})`

const reduceQuery = '(prefers-reduced-transparency: reduce)'
export function glassEffects(): Backdrop {
  const read = () => getBrowserWindow()

  function subscribe(listener: () => void) {
    const host = read()
    if (!host?.matchMedia) return () => {}
    const query = host.matchMedia(reduceQuery)
    query.addEventListener?.('change', listener)
    return () => query.removeEventListener?.('change', listener)
  }

  function getMode() {
    if (
      read()?.matchMedia?.(reduceQuery).matches ||
      typeof CSS === 'undefined' ||
      !CSS.supports
    ) {
      return 'solid'
    }
    // Probe the full filter list so a browser that only accepts blur keeps its material.
    if (CSS.supports(regularQuery)) return regularBlur
    return CSS.supports('backdrop-filter', 'blur(1px)') ||
      CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
      ? 'blur(24px)'
      : 'solid'
  }

  return { subscribe, getMode }
}

import type {
  NativeViewStateUpdate,
  NativeStyleEngine,
} from '@thestralui/contracts/styling/mounted-styles'

/**
 * CSS-shaped Input color styles lower back to React Native TextInput props.
 * Keeping this table beside native color processing makes the runtime and
 * compiler use one RN compatibility boundary after token resolution.
 */
export const nativeTextInputColorProps: Readonly<Record<string, string>> = {
  placeholderTextColor: 'placeholderTextColor',
  selectionColor: 'selectionColor',
  cursorColor: 'cursorColor',
  selectionHandleColor: 'selectionHandleColor',
}

const nativeOutlineProps = [
  'outlineStyle',
  'outlineWidth',
  'outlineColor',
  'outlineOffset',
] as const

const nativeIntrinsicSizeProps = [
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
] as const

/** drops CSS values Fabric cannot accept; state tables use null to clear lower layers */
export function normalizeNativeStyle(
  style: Record<string, unknown>,
  reset = false
): Record<string, unknown> {
  let next: Record<string, unknown> | undefined

  if (style.outlineStyle === 'none') {
    next = { ...style }
    for (const key of nativeOutlineProps) {
      if (reset) {
        next[key] = null
      } else {
        delete next[key]
      }
    }
  }

  for (const key of nativeIntrinsicSizeProps) {
    const value = style[key]
    if (value === 'max-content' || value === 'min-content' || value === 'fit-content') {
      next ||= { ...style }
      if (reset) {
        next[key] = null
      } else {
        delete next[key]
      }
    }
  }

  return next ?? style
}

export function createViewStateBatch(readEngine: () => NativeStyleEngine | null) {
  let pending: NativeViewStateUpdate[] | null = null
  let flushListener: ((entries: NativeViewStateUpdate[]) => void) | null = null

  /**
   * instrumentation hook: called after each batched native flush with the
   * flushed entries (benchmarks, parity tests)
   */
  function setNativeStyleEngineFlushListener(
    cb: ((entries: NativeViewStateUpdate[]) => void) | null
  ): void {
    flushListener = cb
  }

  // per view id, how many pending entries a render of that view superseded
  let superseded: Map<number, number> | null = null

  function queueNativeViewState(entry: NativeViewStateUpdate): void {
    if (!readEngine()) return
    if (!pending) {
      const batch: NativeViewStateUpdate[] = []
      pending = batch
      queueMicrotask(() => {
        if (pending !== batch) return
        let entries = batch
        const dropped = superseded
        pending = null
        superseded = null
        if (dropped) {
          entries = entries.filter(
            (queued, index) => index >= (dropped.get(queued.id) ?? 0)
          )
        }
        if (!entries.length) return
        readEngine()?.applyViewStates(entries)
        flushListener?.(entries)
      })
    }
    pending.push(entry)
  }

  /**
   * a render of a linked view commits its current styles, so updates it queued
   * before rendering carry older props and must not land after that commit: a
   * parent passing a raw theme value re-renders the view with the new value
   * while the view's own theme listener queued a push of the old one
   */
  function supersedeNativeViewStates(id: number): void {
    if (!pending) return
    ;(superseded ||= new Map()).set(id, pending.length)
  }

  return {
    reset() {
      pending = superseded = null
    },
    setNativeStyleEngineFlushListener,
    queueNativeViewState,
    supersedeNativeViewStates,
  }
}

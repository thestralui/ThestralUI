'use client'

import { useLayoutEffect, useRef, type RefObject } from 'react'

type SelectionHost = {
  revealSelection(tag: number): Promise<void>
  revealSelectionWithContext?(tag: number, related: number[]): Promise<void>
}

export function createSelectionReveal<
  Host extends { measure?(callback: () => void): void },
>(
  read: () => SelectionHost | undefined,
  findNodeHandle: (node: Host) => number | null | undefined,
  requestFrame: (callback: () => void) => number,
  cancelFrame: (frame: number) => void
) {
  /**
   * Attach this ref to the selected choice when changing it can reflow the form.
   * Related selections in the same pane are included in priority order when they fit.
   */
  return function useMaterialSelectionReveal(
    value?: string,
    related?: readonly RefObject<Host | null>[]
  ): RefObject<Host | null> | undefined {
    const selected = useRef<Host>(null)
    const previous = useRef(value)
    const companions = useRef(related)
    const pendingHost = useRef<(() => void) | null>(null)
    useLayoutEffect(() => {
      companions.current = related
      pendingHost.current?.()
    })
    const material = read()
    useLayoutEffect(() => {
      const from = previous.current
      previous.current = value
      if (from == null || value == null || from === value || !material?.revealSelection)
        return
      // A JS frame can run before the native selection and new text bounds
      // reach the screen. Wait for the selected host's layout before asking
      // Android to reveal it. A superseding choice owns the next scroll.
      let active = true
      // Match Android's long animation window. Never scroll to a choice
      // remounted later by an unrelated page or list update.
      const reflowEnds = performance.now() + 500
      const measure = () => {
        const target = selected.current
        if (!active) return
        // Reflow can replace the host without changing its selected value.
        // The removed host may never deliver its measurement. Transfer only
        // a pending request, so a later resize cannot undo a manual scroll.
        const followHost = () => {
          if (selected.current === target) return
          pendingHost.current = null
          if (performance.now() < reflowEnds) frame = requestFrame(measure)
        }
        pendingHost.current = followHost
        // The old row can disappear a commit before its replacement mounts.
        // Keep the layout listener armed during the gap without polling.
        if (!target) return
        const reveal = () => {
          if (
            !active ||
            pendingHost.current !== followHost ||
            selected.current !== target
          )
            return
          pendingHost.current = null
          const tag = findNodeHandle(target)
          if (tag == null) return
          const single = () => {
            if (active && selected.current === target) {
              void material.revealSelection(tag).catch(() => {})
            }
          }
          if (!material.revealSelectionWithContext || !companions.current?.length) {
            return single()
          }
          const tags: number[] = []
          for (const ref of companions.current) {
            const peer = ref.current && findNodeHandle(ref.current)
            if (peer != null && peer !== tag) tags.push(peer)
          }
          // A related host can unmount while the bridge is resolving its tag.
          if (tags.length)
            void material.revealSelectionWithContext(tag, tags).catch(single)
          else single()
        }
        if (target.measure) target.measure(reveal)
        else reveal()
      }
      let frame = requestFrame(measure)
      return () => {
        active = false
        pendingHost.current = null
        cancelFrame(frame)
      }
    }, [material, value])
    return value != null && material?.revealSelection ? selected : undefined
  }
}

export { SystemSymbol } from '@thestralui/helpers-thestralui/ControlSymbol'
import { getNativeCapabilities } from '@thestralui/constants'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { AccessibilityInfo, findNodeHandle, type ViewInstance } from 'react-native'
import { observeMaterialTransparency } from './materialTransparency.native'
import {
  makePreferenceStore,
  type HapticFeedback,
  type SystemPreferences,
} from './appearanceModel'

type AppearanceModule = {
  getSettings(): Promise<SystemPreferences>
  feedback(kind: HapticFeedback): Promise<void>
  addListener(
    event: 'settingsChanged',
    callback: (value: SystemPreferences) => void
  ): { remove(): void }
}

export function performHaptic(kind: HapticFeedback) {
  const { modules, platform } = getNativeCapabilities()
  const host = platform === 'ios' ? modules.ThestralAppearance : modules.ThestralMaterial
  void host?.feedback?.(kind)?.catch(() => {})
}

/**
 * Attach this ref to the selected choice when changing it can reflow the form.
 * Related selections in the same pane are included in priority order when they fit.
 */
export function useMaterialSelectionReveal(
  value?: string,
  related?: readonly RefObject<ViewInstance | null>[]
): RefObject<ViewInstance | null> | undefined {
  const selected = useRef<ViewInstance>(null)
  const previous = useRef(value)
  const companions = useRef(related)
  const pendingHost = useRef<(() => void) | null>(null)
  useLayoutEffect(() => {
    companions.current = related
    pendingHost.current?.()
  })
  const { modules, platform } = getNativeCapabilities()
  const material = platform === 'android' && modules.ThestralMaterial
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
        if (performance.now() < reflowEnds) frame = requestAnimationFrame(measure)
      }
      pendingHost.current = followHost
      // The old row can disappear a commit before its replacement mounts.
      // Keep the layout listener armed during the gap without polling.
      if (!target) return
      const reveal = () => {
        if (!active || pendingHost.current !== followHost || selected.current !== target)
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
        if (tags.length) void material.revealSelectionWithContext(tag, tags).catch(single)
        else single()
      }
      if (target.measure) target.measure(reveal)
      else reveal()
    }
    let frame = requestAnimationFrame(measure)
    return () => {
      active = false
      pendingHost.current = null
      cancelAnimationFrame(frame)
    }
  }, [material, value])
  return value != null && material?.revealSelection ? selected : undefined
}

// Moving the viewport can leave the accessibility cursor on a hidden child.
// A view focus event alone does not move Android's accessibility cursor.
export function requestReaderFocus(
  node: Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0]
) {
  const { modules, platform } = getNativeCapabilities()
  const material = platform === 'android' && modules.ThestralMaterial
  if (!material?.requestReaderFocus) {
    AccessibilityInfo.sendAccessibilityEvent(node, 'focus')
    return
  }
  const tag = findNodeHandle(node)
  if (tag == null) return
  // The target may have unmounted between layout and native tag resolution.
  void material.requestReaderFocus(tag).catch(() => {})
}

export const useSystemPreferences = makePreferenceStore((receive) => {
  const { modules, platform } = getNativeCapabilities()
  const appearance =
    platform === 'ios'
      ? (modules.ThestralAppearance as AppearanceModule | undefined)
      : undefined

  let alive = true
  if (appearance) {
    let observed = false
    const subscription = appearance.addListener('settingsChanged', (settings) => {
      observed = true
      if (alive) receive(settings)
    })
    void appearance.getSettings().then(
      (settings) => {
        if (alive && !observed) receive(settings)
      },
      () => {}
    )
    return () => {
      alive = false
      subscription.remove()
    }
  }
  function follow(
    key: keyof SystemPreferences,
    event:
      | 'reduceMotionChanged'
      | 'highTextContrastChanged'
      | 'darkerSystemColorsChanged'
      | 'boldTextChanged'
      | 'reduceTransparencyChanged',
    read: () => Promise<boolean>
  ) {
    let observed = false
    const sub = AccessibilityInfo.addEventListener(event, (state: boolean) => {
      observed = true
      if (alive) receive({ [key]: state })
    })
    // A native read can reject during activity replacement. Keep the
    // subscription alive so its next event can supply the missing value.
    void read().then(
      (state) => {
        if (alive && !observed) receive({ [key]: state })
      },
      () => {}
    )
    return sub
  }
  const subs = [
    follow('reduceMotion', 'reduceMotionChanged', () =>
      AccessibilityInfo.isReduceMotionEnabled()
    ),
  ]
  const stopMaterial = observeMaterialTransparency((reduceTransparency) =>
    receive({ reduceTransparency })
  )
  const material = modules.ThestralMaterial
  const bold =
    platform === 'android' && material?.isBoldTextEnabled
      ? material.addListener('boldTextChanged', ({ enabled }: { enabled: boolean }) => {
          if (alive) receive({ boldText: enabled })
        })
      : undefined
  if (bold) receive({ boldText: material.isBoldTextEnabled() })
  if (platform === 'android')
    subs.push(
      follow('increaseContrast', 'highTextContrastChanged', () =>
        AccessibilityInfo.isHighTextContrastEnabled()
      )
    )
  if (platform === 'ios')
    subs.push(
      follow('increaseContrast', 'darkerSystemColorsChanged', () =>
        AccessibilityInfo.isDarkerSystemColorsEnabled()
      ),
      follow('boldText', 'boldTextChanged', () => AccessibilityInfo.isBoldTextEnabled()),
      follow('reduceTransparency', 'reduceTransparencyChanged', () =>
        AccessibilityInfo.isReduceTransparencyEnabled()
      )
    )
  return () => {
    alive = false
    bold?.remove()
    stopMaterial?.()
    subs.forEach((sub) => sub.remove())
  }
})

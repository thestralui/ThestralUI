type MaterialSettings = {
  isTransparencyReduced?: () => boolean
  addListener: (
    name: 'transparencyChanged',
    listener: (event: { reduced: boolean }) => void
  ) => { remove: () => void }
}

type Accessibility = {
  addEventListener?(
    event: 'reduceTransparencyChanged',
    listener: (value: boolean) => void
  ): { remove(): void }
  isReduceTransparencyEnabled?(): Promise<boolean>
}
export function createTransparencySource(
  readMaterial: () => MaterialSettings | undefined,
  readAccessibility: () => Accessibility
) {
  function observeMaterialTransparency(receive: (value: boolean) => void) {
    // React Native only implements its transparency setting on Apple platforms.
    const material = readMaterial()
    if (!material?.isTransparencyReduced) return
    // Events already queued on the JS thread can outlive their Android window.
    // Never let an old listener change the policy of a newly mounted surface.
    let active = true
    const subscription = material.addListener('transparencyChanged', ({ reduced }) => {
      if (active) receive(reduced)
    })
    receive(material.isTransparencyReduced())
    return () => {
      active = false
      subscription.remove()
    }
  }

  // one Reduce Transparency subscription shared by every Glass
  let reduced = false
  let stopTransparency: (() => void) | undefined
  const listeners = new Set<() => void>()

  function setReduced(value: boolean) {
    if (value === reduced) return
    reduced = value
    listeners.forEach((listener) => listener())
  }

  function observeTransparency() {
    const AccessibilityInfo = readAccessibility()
    let active = true
    let changed = false
    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceTransparencyChanged',
      (value) => {
        changed = true
        if (active) setReduced(value)
      }
    )
    AccessibilityInfo.isReduceTransparencyEnabled?.().then(
      (value) => active && !changed && setReduced(value),
      () => {}
    )
    return () => {
      active = false
      subscription?.remove()
    }
  }

  function subscribe(listener: () => void) {
    listeners.add(listener)
    if (listeners.size === 1) {
      stopTransparency = observeMaterialTransparency(setReduced) ?? observeTransparency()
    }
    return () => {
      listeners.delete(listener)
      if (!listeners.size) {
        stopTransparency?.()
        stopTransparency = undefined
      }
    }
  }

  return { subscribe, observeMaterialTransparency, getSnapshot: () => reduced }
}

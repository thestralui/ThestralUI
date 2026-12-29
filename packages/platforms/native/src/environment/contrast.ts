type ContrastHost = {
  Platform: { OS: string }
  AccessibilityInfo: {
    addEventListener(
      event: 'darkerSystemColorsChanged' | 'highTextContrastChanged',
      publish: (enabled: boolean) => void
    ): { remove(): void }
    isDarkerSystemColorsEnabled?(): Promise<boolean>
    isHighTextContrastEnabled?(): Promise<boolean>
  }
}

export function createContrastStore(native: ContrastHost) {
  const listeners = new Set<() => void>()
  let high = false
  let unsubscribe: (() => void) | undefined

  function subscribe(listener: () => void) {
    if (
      (native.Platform.OS !== 'ios' && native.Platform.OS !== 'android') ||
      typeof native.AccessibilityInfo?.addEventListener !== 'function'
    )
      return () => {}
    listeners.add(listener)
    if (listeners.size === 1) {
      let current = true
      let changed = false
      const publish = (value: boolean) => {
        if (!current || high === value) return
        high = value
        listeners.forEach((notify) => notify())
      }
      const ios = native.Platform.OS === 'ios'
      const subscription = native.AccessibilityInfo.addEventListener(
        ios ? 'darkerSystemColorsChanged' : 'highTextContrastChanged',
        (value) => {
          changed = true
          publish(value)
        }
      )
      const query = ios
        ? native.AccessibilityInfo?.isDarkerSystemColorsEnabled?.()
        : native.AccessibilityInfo?.isHighTextContrastEnabled?.()
      query?.then(
        (value) => !changed && publish(value),
        () => {}
      )
      unsubscribe = () => {
        current = false
        subscription?.remove()
      }
    }
    return () => {
      listeners.delete(listener)
      if (!listeners.size) {
        unsubscribe?.()
        unsubscribe = undefined
      }
    }
  }

  return { subscribe, getSnapshot: () => high }
}

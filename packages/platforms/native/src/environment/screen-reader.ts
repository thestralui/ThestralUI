type Accessibility = {
  addEventListener(
    event: 'screenReaderChanged',
    receive: (enabled: boolean) => void
  ): { remove(): void }
  isScreenReaderEnabled(): Promise<boolean>
}

// Multiple rails share one subscription. An event wins over a pending
// initial read, including when the last observer has already unsubscribed.
export function createScreenReaderStore(accessibility: () => Accessibility): {
  getReader(): boolean
  subscribeReader(notify: () => void): () => void
} {
  const readerListeners = new Set<() => void>()
  let readerEnabled = false
  let stopReader: (() => void) | undefined
  const getReader = () => readerEnabled
  function publishReader(enabled: boolean) {
    if (enabled === readerEnabled) return
    readerEnabled = enabled
    readerListeners.forEach((notify) => notify())
  }

  function subscribeReader(notify: () => void) {
    readerListeners.add(notify)
    if (readerListeners.size === 1) {
      let active = true
      let pending = true
      const reader = accessibility()
      const subscription = reader.addEventListener('screenReaderChanged', (value) => {
        pending = false
        if (active) publishReader(value)
      })
      void reader.isScreenReaderEnabled().then(
        (value) => {
          if (pending) publishReader(value)
        },
        () => {}
      )
      stopReader = () => {
        active = false
        pending = false
        subscription.remove()
      }
    }
    return () => {
      readerListeners.delete(notify)
      if (!readerListeners.size) {
        stopReader?.()
        stopReader = undefined
      }
    }
  }

  return { getReader, subscribeReader }
}

type MaterialOrder = {
  setRailReadingOrder?(tag: number, rtl: boolean): Promise<void>
  setTabReadingOrder?(tag: number, rtl: boolean): Promise<void>
}

export function setReadingOrder(
  material: MaterialOrder | undefined,
  tabs: boolean,
  rtl: boolean,
  getTag: () => number | null | undefined
) {
  const order = tabs ? material?.setTabReadingOrder : material?.setRailReadingOrder
  if (!order) return
  const tag = getTag()
  // The recycler may unmount while the native UI queue resolves the tag.
  if (tag != null) void order.call(material, tag, rtl).catch(() => {})
}

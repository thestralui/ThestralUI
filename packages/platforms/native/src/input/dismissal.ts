type Activity = {
  BackHandler: {
    addEventListener(
      event: 'hardwareBackPress',
      listener: () => boolean
    ): { remove(): void }
  }
}

export function subscribeBack(native: Activity, listener: () => boolean) {
  // Embedded renderers can deliver Back through the modal window alone.
  if (!('BackHandler' in native)) return
  const subscription = native.BackHandler.addEventListener('hardwareBackPress', listener)
  return () => subscription.remove()
}

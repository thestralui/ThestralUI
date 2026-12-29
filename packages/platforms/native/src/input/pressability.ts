export type PressHandlers<Event> = {
  onClick(event: Event): void
  onResponderGrant(event: Event): void | boolean
  onResponderMove(event: Event): void
  onResponderRelease(event: Event): void
  onResponderTerminate(event: Event): void
  onResponderTerminationRequest(): boolean
  onStartShouldSetResponder(): boolean
}

// Older hosts expose pressability only through the private module. Look it up
// on the first press render, after the native runtime has initialized.
export function resolvePressability<Hook>(
  native: { usePressability?: Hook; default?: { usePressability?: Hook } },
  legacy: () => Hook
): Hook {
  return native.usePressability ?? native.default?.usePressability ?? legacy()
}

export function getPressability(): typeof import('react-native').usePressability {
  return resolvePressability(
    require('react-native'),
    () => require('react-native/Libraries/Pressability/usePressability').default
  )
}

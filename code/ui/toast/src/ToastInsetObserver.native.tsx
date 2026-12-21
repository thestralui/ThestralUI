import { useRef } from 'react'
import { Dimensions, Platform } from 'react-native'
import { View, type ThestralUIElement } from '@thestralui/core'
import type { ToastInsetObserverProps } from './ToastInsetObserver'

// Only the host knows whether tabs already consume the taskbar or system inset.
// Window-level safe-area tokens alone cannot observe that change.
function getListener() {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      return (
        require('react-native-safe-area-context') as typeof import('react-native-safe-area-context')
      ).SafeAreaListener
    } catch {
      // Standalone applications can keep the existing safe-area token fallback.
    }
  }
}
const Listener = getListener()

export function ToastInsetObserver({ onInset, portalToRoot }: ToastInsetObserverProps) {
  const host = useRef<ThestralUIElement>(null)
  const generation = useRef(0)
  if (!Listener) return null
  return (
    <View
      ref={host}
      collapsable={false}
      position="absolute"
      inset={0}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
    >
      <Listener
        onChange={({ insets }) => {
          const current = ++generation.current
          if (!portalToRoot) {
            onInset(insets.bottom)
            return
          }
          host.current?.measureInWindow((_x, y, _width, height) => {
            if (host.current && current === generation.current && height > 0) {
              const outside = Math.max(0, Dimensions.get('window').height - y - height)
              onInset(outside + insets.bottom)
            }
          })
        }}
      />
    </View>
  )
}

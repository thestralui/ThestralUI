import { createElement, useEffect, useState } from 'react'
import { AccessibilityInfo, Image, Platform } from 'react-native'

export function useVoiceOver() {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    if (Platform.OS !== 'ios') return
    let pending = true
    const change = AccessibilityInfo.addEventListener('screenReaderChanged', (value) => {
      pending = false
      setEnabled(value)
    })
    void AccessibilityInfo.isScreenReaderEnabled().then((value) => {
      if (pending) setEnabled(value)
    })
    return () => {
      pending = false
      change.remove()
    }
  }, [])
  return enabled
}

export function PortraitImage({ uri, onError }: { uri: string; onError: () => void }) {
  return createElement(Image, {
    source: { uri },
    accessible: false,
    alt: '',
    onError,
    style: { width: 32, height: 32 },
  })
}
export {
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'

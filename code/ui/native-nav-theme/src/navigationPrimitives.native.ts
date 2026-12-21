import { createElement, useEffect, useState } from 'react'
import {
  AccessibilityInfo,
  findNodeHandle,
  Image,
  Platform,
  type View,
} from 'react-native'

export function hideSearchKeyboard(row: View, restoring = false) {
  const material = (globalThis as any).expo?.modules?.ThestralMaterial
  const hide = restoring
    ? material?.hideRestoredSearchKeyboard
    : material?.hideSearchKeyboard
  if (!hide) return false
  const tag = findNodeHandle(row)
  if (tag == null) return false
  void hide(tag).catch(() => {})
  return true
}

export function focusSelectedTab(view: View) {
  const material = (globalThis as any).expo?.modules?.ThestralMaterial
  if (!material?.focusSelectedTab) return
  // Fabric must commit the new selected state before Android can validate it.
  const frame = requestAnimationFrame(() => {
    const tag = findNodeHandle(view)
    if (tag != null) void material.focusSelectedTab(tag).catch(() => {})
  })
  return () => cancelAnimationFrame(frame)
}

// React Native maps the generic Enter hint to 'default', which requests
// Done on Android. IME_ACTION_NONE leaves the keyboard's Return key in place.
export function enterKeyType() {
  return Platform.OS === 'ios' ? 'default' : 'none'
}

export function useVoiceOver() {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return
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
    style:
      Platform.OS === 'android'
        ? { width: '100%', height: '100%' }
        : { width: 32, height: 32 },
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

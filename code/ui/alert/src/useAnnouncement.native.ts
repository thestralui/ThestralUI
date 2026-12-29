import { announce } from './announcements'
import { getNativeCapabilities } from '@thestralui/constants'
import { useEffect, useRef } from 'react'
import { AccessibilityInfo } from 'react-native'

export function useAnnouncement(message: string, live: 'assertive' | 'polite') {
  const last = useRef('')
  useEffect(() => {
    if (message && last.current !== message) {
      if (getNativeCapabilities().platform === 'android') {
        // Subsequent changes are already spoken by the Android live region.
        if (!last.current) announce(AccessibilityInfo, message)
      } else announce(AccessibilityInfo, message, live === 'polite')
    }
    last.current = message
  }, [message, live])
}

import { announce } from '../../../runtime/ports/announcements'
import { getNativeCapabilities } from '../../../runtime/ports/control-mode'
import { useEffect, useRef } from 'react'
import { AccessibilityInfo } from '../../../styling/ports/native-host'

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

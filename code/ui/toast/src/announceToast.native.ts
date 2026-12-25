import { AccessibilityInfo } from 'react-native'

export function announceToast(message: string) {
  AccessibilityInfo.announceForAccessibilityWithOptions?.(message, { queue: false })
}

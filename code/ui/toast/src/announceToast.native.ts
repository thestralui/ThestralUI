import { announce } from './announcements'
import { controlText } from '@thestralui/native'
import type { ReactNode } from 'react'
import { AccessibilityInfo } from 'react-native'

export function announceToast(title: ReactNode, description?: ReactNode) {
  const message = [controlText(title), controlText(description)]
    .filter(Boolean)
    .join('. ')
  if (!message) return
  announce(AccessibilityInfo, message, false)
}

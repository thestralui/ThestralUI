import { announce } from '../../../runtime/ports/announcements'
import { controlText } from '../../../styling/ports/native-controls'
import type { ReactNode } from 'react'
import { AccessibilityInfo } from '../../../styling/ports/native-host'

export function announceToast(title: ReactNode, description?: ReactNode) {
  const message = [controlText(title), controlText(description)]
    .filter(Boolean)
    .join('. ')
  if (!message) return
  announce(AccessibilityInfo, message, false)
}

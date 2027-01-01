import { useEffect, useRef, type ReactNode } from 'react'
import { announce } from '../../runtime/ports/announcements'
import { AccessibilityInfo } from '../../styling/ports/native-host'

export function useStatus(text = '', delayMs = 0): ReactNode {
  const last = useRef('')
  useEffect(() => {
    function speak() {
      if (text && last.current !== text) announce(AccessibilityInfo, text)
      last.current = text
    }
    if (!delayMs || !text) return speak()
    const timer = setTimeout(speak, delayMs)
    return () => clearTimeout(timer)
  }, [text, delayMs])
  return null
}

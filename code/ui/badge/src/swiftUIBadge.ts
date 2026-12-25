import { cloneElement, isValidElement, type ReactNode } from 'react'
import type { CommonViewModifierProps } from '@expo/ui/swift-ui'

type SwiftUI = Pick<typeof import('@expo/ui/swift-ui'), 'Text' | 'Label'>
type Modifiers = Pick<
  typeof import('@expo/ui/swift-ui/modifiers'),
  'badge' | 'accessibilityValue'
>

let loadSwiftUI: (() => SwiftUI & Modifiers) | undefined
let swiftUI: (SwiftUI & Modifiers) | undefined

// Keep the peer out of the ordinary Badge dependency graph. Metro follows
// even lazy require() calls when it builds a non-Expo application.
export function registerSwiftUI(load: () => SwiftUI & Modifiers) {
  loadSwiftUI = load
  swiftUI = undefined
}

export function swiftUIBadge(
  child: ReactNode,
  value: string,
  spokenValue: string,
  testID?: string
) {
  if (!loadSwiftUI || !isValidElement<CommonViewModifierProps>(child)) return
  swiftUI ??= loadSwiftUI()
  if (child.type !== swiftUI.Text && child.type !== swiftUI.Label) return

  // SwiftUI reads the badge from its row. Keep the row's existing modifiers
  // and accessible name, and expose the full count when the ink is abbreviated.
  const modifiers = [...(child.props.modifiers ?? []), swiftUI.badge(value)]
  if (spokenValue !== value) modifiers.push(swiftUI.accessibilityValue(spokenValue))
  return cloneElement(child, { modifiers, testID: testID ?? child.props.testID })
}

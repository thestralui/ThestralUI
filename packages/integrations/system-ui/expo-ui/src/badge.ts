import { cloneElement, isValidElement, type ReactNode } from 'react'
import type { CommonViewModifierProps } from '@expo/ui/swift-ui'

type SwiftUI = Pick<typeof import('@expo/ui/swift-ui'), 'Text' | 'Label'>
type Modifiers = Pick<
  typeof import('@expo/ui/swift-ui/modifiers'),
  'badge' | 'accessibilityValue'
>

export function createBadgeDecorator(loadSwiftUI: () => SwiftUI & Modifiers) {
  let swiftUI: (SwiftUI & Modifiers) | undefined

  return function swiftUIBadge(
    child: ReactNode,
    value: string,
    spokenValue: string,
    testID?: string
  ) {
    if (!isValidElement<CommonViewModifierProps>(child)) return
    swiftUI ??= loadSwiftUI()
    if (child.type !== swiftUI.Text && child.type !== swiftUI.Label) return

    // SwiftUI reads the badge from its row. Keep the row's existing modifiers
    // and accessible name, and expose the full count when the ink is abbreviated.
    const modifiers = [...(child.props.modifiers ?? []), swiftUI.badge(value)]
    if (spokenValue !== value) modifiers.push(swiftUI.accessibilityValue(spokenValue))
    return cloneElement(child, { modifiers, testID: testID ?? child.props.testID })
  }
}

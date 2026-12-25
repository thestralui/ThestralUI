import { registerSwiftUI } from './swiftUIBadge'

// App setup can run before the native registry exists. Defer both peers
// until an iOS Badge needs to decorate a SwiftUI row.
registerSwiftUI(() => {
  const { Text, Label } = require('@expo/ui/swift-ui')
  const { badge, accessibilityValue } = require('@expo/ui/swift-ui/modifiers')
  return { Text, Label, badge, accessibilityValue }
})

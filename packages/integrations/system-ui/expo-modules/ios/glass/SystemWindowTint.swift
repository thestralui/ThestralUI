import UIKit

@MainActor
private final class WindowTintStack {
  var original: UIColor?
  var applied: UIColor?
  var entries: [(owner: ObjectIdentifier, color: UIColor)] = []

  init(_ window: UIWindow) { original = Self.authoredTint(window) }

  private static func authoredTint(_ window: UIWindow) -> UIColor? {
    // UIKit returns its inherited system tint even for a window with no explicit value.
    window.tintColor == UIView().tintColor ? nil : window.tintColor
  }

  func update(_ owner: ObjectIdentifier, _ color: UIColor?, in window: UIWindow) {
    // A host app may supply a new window tint while this scope is active.
    if let applied, !applied.isEqual(window.tintColor) { original = Self.authoredTint(window) }
    if let index = entries.firstIndex(where: { $0.owner == owner }) {
      if let color { entries[index].color = color }
      else { entries.remove(at: index) }
    } else if let color {
      entries.append((owner, color))
    }
    applied = entries.last?.color
    window.tintColor = applied ?? original
  }
}

/// Each mounted bridge can affect only the UIWindow containing its native view.
@MainActor
final class SystemWindowTintScope {
  private static let windows = NSMapTable<UIWindow, WindowTintStack>.weakToStrongObjects()
  private weak var attached: UIWindow?

  func apply(_ color: UIColor?, in window: UIWindow?) {
    let owner = ObjectIdentifier(self)
    if let old = attached, old !== window || color == nil {
      if let stack = Self.windows.object(forKey: old) {
        stack.update(owner, nil, in: old)
        if stack.entries.isEmpty { Self.windows.removeObject(forKey: old) }
      }
      attached = nil
    }
    guard let color, let window else { return }
    let stack = Self.windows.object(forKey: window) ?? WindowTintStack(window)
    Self.windows.setObject(stack, forKey: window)
    attached = window
    stack.update(owner, color, in: window)
  }
}

import UIKit

/// UIKit reads the selected tab's content scroll view when deciding whether to minimize.
@MainActor
final class NavigationScrollBinding {
  private weak var screen: UIViewController?
  private weak var tab: UIViewController?
  private weak var scroll: UIScrollView?
  private weak var previousScreenScroll: UIScrollView?
  private weak var previousTabScroll: UIScrollView?

  func update(in region: UIView) {
    // The marked primary scroller precedes its content, including any horizontal rails it hosts.
    var content: UIView? = region.subviews.first
    while let view = content, !(view is UIScrollView) { content = view.subviews.first }
    var responder = region.next
    while let current = responder, !(current is UIViewController) { responder = current.next }
    guard region.window != nil, let primary = content as? UIScrollView,
          let owner = responder as? UIViewController else {
      remove()
      return
    }

    var scene = owner
    while let parent = scene.parent, !(parent is UITabBarController) {
      if let stack = parent as? UINavigationController, stack.topViewController !== scene {
        remove()
        return
      }
      scene = parent
    }
    guard scene.parent is UITabBarController else {
      remove()
      return
    }
    if owner !== screen || scene !== tab || primary !== scroll {
      remove()
      previousScreenScroll = owner.contentScrollView(for: .bottom)
      previousTabScroll = scene.contentScrollView(for: .bottom)
      screen = owner
      tab = scene
      scroll = primary
    }
    if owner.contentScrollView(for: .bottom) !== primary {
      owner.setContentScrollView(primary, for: .bottom)
    }
    if scene !== owner, scene.contentScrollView(for: .bottom) !== primary {
      scene.setContentScrollView(primary, for: .bottom)
    }
  }

  var tabController: UITabBarController? { tab?.parent as? UITabBarController }

  var automaticBottomInset: CGFloat {
    guard let scroll else { return 0 }
    return max(0, scroll.adjustedContentInset.bottom - scroll.contentInset.bottom)
  }

  /// All rectangles are in the scroll region's physical coordinate system.
  static func bottomClearance(in bounds: CGRect, guide: CGRect, accessory: CGRect?, inline: Bool = false, tabBar: CGRect? = nil) -> CGFloat {
    guard !bounds.isEmpty, !guide.isEmpty else { return 0 }
    var edge = min(bounds.maxY, guide.maxY)
    if let accessory, !accessory.isEmpty, bounds.intersects(accessory) {
      // In the inline environment the tab items and accessory share this physical top edge.
      // The controller guide may preserve the previous expanded accessory clearance.
      edge = inline ? min(bounds.maxY, accessory.minY) : min(edge, accessory.minY)
    }
    // A minimized tab bar can float inside the public content guide. Keep the
    // final feed actions above its painted surface; a top bar or sidebar is independent.
    if let tabBar, !tabBar.isEmpty, bounds.intersects(tabBar),
       tabBar.minY >= bounds.midY, tabBar.width > tabBar.height {
      edge = min(edge, tabBar.minY)
    }
    return max(0, min(bounds.height, bounds.maxY - edge))
  }

  static func keyboardClearance(in bounds: CGRect, keyboard: CGRect, restingHeight: CGFloat) -> CGFloat {
    guard !bounds.isEmpty, keyboard.height > restingHeight + 1,
          keyboard.minX <= bounds.minX + 1, keyboard.maxX >= bounds.maxX - 1,
          keyboard.maxY >= bounds.maxY - 1 else { return 0 }
    return max(0, min(bounds.height, bounds.maxY - keyboard.minY))
  }

  func remove() {
    if let scroll {
      if let screen, screen.contentScrollView(for: .bottom) === scroll {
        screen.setContentScrollView(previousScreenScroll === scroll ? nil : previousScreenScroll, for: .bottom)
      }
      if let tab, tab !== screen, tab.contentScrollView(for: .bottom) === scroll {
        tab.setContentScrollView(previousTabScroll === scroll ? nil : previousTabScroll, for: .bottom)
      }
    }
    screen = nil
    tab = nil
    scroll = nil
    previousScreenScroll = nil
    previousTabScroll = nil
  }
}

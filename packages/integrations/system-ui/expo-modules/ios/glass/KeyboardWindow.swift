import UIKit

// Ask the current responder chain for its window. An app can have several
// foreground scenes, each with its own key window.
@MainActor private final class KeyboardResponderQuery: NSObject {
  weak var window: UIWindow?
}

extension UIWindow {
  @objc fileprivate func thestralLocateKeyboard(_ query: KeyboardResponderQuery) {
    query.window = self
  }

  static func keyboardOwner() -> UIWindow? {
    let query = KeyboardResponderQuery()
    UIApplication.shared.sendAction(#selector(thestralLocateKeyboard(_:)), to: nil, from: query, for: nil)
    return query.window
  }

  var keyboardWindowMetrics: [String: Any]? {
    guard let scene = windowScene else { return nil }
    let origin = convert(bounds.origin, to: scene.screen.coordinateSpace)
    return ["windowID": scene.session.persistentIdentifier, "x": origin.x, "y": origin.y]
  }
}

import UIKit

@main
struct CommandScopeResponderTests {
  @MainActor static func main() {
    guard #available(iOS 26, *) else { return }
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 400, height: 850))
    let host = UIViewController()
    window.rootViewController = host
    window.makeKeyAndVisible()
    let scope = CommandScopeView(appContext: nil)
    scope.setCommands([["id": "find", "key": "k", "title": "Find", "focusSearch": false]])
    host.view.addSubview(scope)
    precondition(scope.window === window)
    precondition(scope.keyCommands?.first?.input == "k")
    precondition(!scope.canBecomeFirstResponder && !scope.becomeFirstResponder())
    precondition(!scope.isFirstResponder, "The main-menu command owner must preserve system input focus.")
    print("Attaching an active hardware command on iOS 26 leaves the responder available for native menus and text fields.")
  }
}

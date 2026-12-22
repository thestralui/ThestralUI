import UIKit

@main
struct CommandScopeResponderTests {
  @MainActor static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 400, height: 850))
    let host = UIViewController()
    window.rootViewController = host
    window.makeKeyAndVisible()
    let scope = CommandScopeView(appContext: nil)
    scope.setCommands([["id": "find", "key": "k", "title": "Find", "focusSearch": false]])
    host.view.addSubview(scope)
    precondition(scope.window === window)
    precondition(scope.keyCommands?.first?.input == "k")
    let editor = UITextField()
    scope.addSubview(editor)
    precondition(editor.becomeFirstResponder())
    let shortcut = scope.keyCommands!.first!
    precondition(scope.canPerformAction(shortcut.action!, withSender: shortcut))
    precondition(editor.isFirstResponder && !scope.isFirstResponder)
    precondition(!shortcut.wantsPriorityOverSystemBehavior)
    precondition(class_getInstanceMethod(UIApplication.self, shortcut.action!) == nil)
    scope.removeFromSuperview()
    precondition(!scope.canPerformAction(shortcut.action!, withSender: shortcut))
    print("Hardware shortcuts follow the focused scope without changing the global application menu.")
  }
}

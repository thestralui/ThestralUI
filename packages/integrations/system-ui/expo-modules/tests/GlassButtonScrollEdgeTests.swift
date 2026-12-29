import UIKit

@main
final class GlassButtonScrollEdgeTests: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  func application(_ application: UIApplication,
                   didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    let page = UIViewController()
    page.title = "Dining"
    let navigation = UINavigationController(rootViewController: page)
    let window = UIWindow(frame: UIScreen.main.bounds)
    window.rootViewController = navigation
    window.makeKeyAndVisible()
    self.window = window
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
      self.check(window: window, page: page, bar: navigation.navigationBar)
    }
    return true
  }

  private func check(window: UIWindow, page: UIViewController, bar: UINavigationBar) {
    let button = GlassControlButton(type: .system)
    button.configuration = .gray()
    button.setTitle("Filter venues", for: .normal)
    page.view.addSubview(button)
    let edge = bar.convert(bar.bounds, to: page.view).maxY
    button.frame = CGRect(x: page.view.bounds.midX - 100, y: edge - 33, width: 200, height: 44)
    let full = UIAccessibility.convertToScreenCoordinates(button.bounds, in: button)
    let point = button.convert(CGPoint(x: button.bounds.midX, y: button.bounds.midY), to: window)
    let visible = button.accessibilityFrame
    let barEdge = UIAccessibility.convertToScreenCoordinates(bar.bounds, in: bar).maxY
    let centerHitsBar = window.hitTest(point, with: nil)?.isDescendant(of: bar) == true
    let trimmed = abs(visible.minY - barEdge) < 0.5 && abs(visible.maxY - full.maxY) < 0.5
      && visible.width == full.width && visible.height > 0 && visible.height < full.height
    button.frame.origin.y = edge + 10
    let restored = button.accessibilityFrame == UIAccessibility.convertToScreenCoordinates(button.bounds, in: button)
    let success = centerHitsBar && trimmed && restored
    let result = "centerHitsBar=\(centerHitsBar) full=\(full) visible=\(visible) barEdge=\(barEdge) restored=\(restored)"
    try? result.write(to: FileManager.default.temporaryDirectory.appendingPathComponent("menu-frame.txt"),
                      atomically: true, encoding: .utf8)
    print(result)
    exit(success ? 0 : 1)
  }
}

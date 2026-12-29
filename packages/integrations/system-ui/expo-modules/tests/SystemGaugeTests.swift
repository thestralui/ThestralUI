import SwiftUI
import UIKit

@main
final class SystemGaugeTests: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  private let host = UIHostingController(rootView: AnyView(EmptyView()))
  private var samples = Set<Data>()
  private var step = 0
  private let destination = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]

  func application(_ application: UIApplication,
                   didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    let window = UIWindow(frame: UIScreen.main.bounds)
    self.window = window
    window.rootViewController = host
    window.makeKeyAndVisible()
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { self.showReading() }
    return true
  }

  private func showReading() {
    let scheme: ColorScheme = step < 9 ? .light : .dark
    let variant = ["linear", "capacity", "circular"][(step / 3) % 3]
    let fraction = Double(step % 3) / 2
    window?.overrideUserInterfaceStyle = scheme == .light ? .light : .dark
    host.rootView = AnyView(SystemGauge(value: fraction, variant: variant)
      .tint(.purple).padding().frame(width: 220, height: 88)
      .background(Color(uiColor: .systemBackground)).environment(\.colorScheme, scheme))
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
      guard let view = self.host.view else { fatalError("Missing gauge host") }
      let rect = CGRect(x: view.bounds.midX - 120, y: view.bounds.midY - 90, width: 240, height: 180)
      let image = UIGraphicsImageRenderer(size: rect.size).image { context in
        context.cgContext.translateBy(x: -rect.minX, y: -rect.minY)
        precondition(view.drawHierarchy(in: view.bounds, afterScreenUpdates: true))
      }
      guard let png = image.pngData() else { fatalError("No gauge pixels") }
      try! png.write(to: self.destination.appendingPathComponent("\(scheme)-\(variant)-\(fraction).png"))
      self.samples.insert(png)
      self.step += 1
      if self.step.isMultiple(of: 3) {
        precondition(self.samples.count == 3, "\(variant) must draw distinct readings")
        self.samples.removeAll()
      }
      if self.step < 18 { self.showReading() }
      else {
        try! Data("Rendered all 18 live system gauge readings.\n".utf8)
          .write(to: self.destination.appendingPathComponent("result.txt"))
      }
    }
  }
}

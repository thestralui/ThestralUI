import SwiftUI
import UIKit

@main
final class SystemGaugeLayoutTests: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  private let controller = UIViewController()
  private var track: (UIView & UIContentView)!
  private var layout = SystemGaugeLayout()
  private var lastHeight: CGFloat?
  private var index = 0
  private let categories: [UIContentSizeCategory] = [
    .extraSmall, .small, .medium, .large, .extraLarge, .extraExtraLarge, .extraExtraExtraLarge,
    .accessibilityMedium, .accessibilityLarge, .accessibilityExtraLarge,
    .accessibilityExtraExtraLarge, .accessibilityExtraExtraExtraLarge,
  ]
  private let variants = ["linear", "circular", "capacity"]
  private let output = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
  private var observations: [[String: Any]] = []

  func application(_ application: UIApplication,
                   didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    let window = UIWindow(frame: UIScreen.main.bounds)
    self.window = window
    window.rootViewController = controller
    controller.view.backgroundColor = .black
    track = configuration("linear").makeContentView()
    controller.view.addSubview(track)
    window.makeKeyAndVisible()
    DispatchQueue.main.async { self.next() }
    return true
  }

  private func configuration(_ variant: String) -> UIHostingConfiguration<some View, EmptyView> {
    UIHostingConfiguration { SystemGauge(value: 1, variant: variant).tint(Color.green) }.margins(.all, 0)
  }

  private func next() {
    let combinations = categories.count * variants.count
    let test = index < combinations ? index : combinations * 2 - 1 - index
    let variant = variants[test % variants.count]
    controller.traitOverrides.preferredContentSizeCategory = categories[test / variants.count]
    track.configuration = configuration(variant)
    let circular = variant == "circular"
    track.frame = CGRect(x: 34, y: 90, width: circular ? 52 : 266, height: circular ? 52 : 18)
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) {
      self.track.layoutIfNeeded()
      let ideal = self.track.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
      let measured = self.layout.measure(self.track, circular: circular)
      let expected = circular ? max(52, ceil(max(ideal.width, ideal.height))) : max(18, ceil(ideal.height))
      precondition(measured == (self.lastHeight == expected ? nil : expected))
      self.lastHeight = measured ?? self.lastHeight
      guard let actual = self.lastHeight else { fatalError("No gauge allocation") }
      self.track.frame = CGRect(x: 34, y: 90, width: circular ? actual : 266, height: actual)
      self.track.layoutIfNeeded()
      let repeated = self.layout.measure(self.track, circular: circular)
      precondition(repeated == nil, "Repeated geometry changed at step \(self.index): \(actual) to \(String(describing: repeated)), fitting \(ideal)")
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.06) {
        self.verifyPixels(variant: variant, category: self.categories[test / self.variants.count], fit: ideal)
        self.index += 1
        if self.index == combinations * 2 {
          let result = try! JSONSerialization.data(withJSONObject: self.observations, options: [.prettyPrinted])
          try! result.write(to: self.output.appendingPathComponent("gauge-layout.json"))
        } else { self.next() }
      }
    }
  }

  private func verifyPixels(variant: String, category: UIContentSizeCategory, fit: CGSize) {
    let region = CGRect(x: 20, y: 78, width: 290, height: 94)
    let image = UIGraphicsImageRenderer(bounds: region).image { _ in
      precondition(controller.view.drawHierarchy(in: controller.view.bounds, afterScreenUpdates: true))
    }
    let cg = image.cgImage!
    var bytes = [UInt8](repeating: 0, count: cg.width * cg.height * 4)
    bytes.withUnsafeMutableBytes { raw in
      let ctx = CGContext(data: raw.baseAddress, width: cg.width, height: cg.height, bitsPerComponent: 8,
                          bytesPerRow: cg.width * 4, space: CGColorSpaceCreateDeviceRGB(),
                          bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
      ctx.draw(cg, in: CGRect(x: 0, y: 0, width: cg.width, height: cg.height))
    }
    let scale = image.scale
    let frame = track.frame.offsetBy(dx: -region.minX, dy: -region.minY)
    var left = cg.width, right = -1, top = cg.height, end = -1
    for y in 0..<cg.height {
      for x in 0..<cg.width {
        let p = (y * cg.width + x) * 4
        if Int(bytes[p + 1]) > Int(bytes[p]) + 55, Int(bytes[p + 1]) > Int(bytes[p + 2]) + 55 {
          left = min(left, x); right = max(right, x); top = min(top, y); end = max(end, y)
        }
      }
    }
    precondition(right >= left && end >= top, "The system gauge must be visible")
    precondition(CGFloat(left) >= frame.minX * scale - 1 && CGFloat(right + 1) <= frame.maxX * scale + 1 &&
                 CGFloat(top) >= frame.minY * scale - 1 && CGFloat(end + 1) <= frame.maxY * scale + 1,
                 "The system gauge drew outside its allocation at \(category.rawValue), \(variant)")
    precondition(CGFloat(right - left + 1) >= frame.width * scale - 2, "The gauge must fill its allocated width")
    observations.append(["category": category.rawValue, "variant": variant, "fitting": [fit.width, fit.height],
                         "allocated": [frame.width, frame.height], "ink": [left, top, right + 1, end + 1],
                         "scale": scale])
  }
}

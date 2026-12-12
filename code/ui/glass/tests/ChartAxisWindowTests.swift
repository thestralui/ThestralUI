import Accessibility
import SwiftUI
import UIKit

/// Standalone simulator application that checks the enlarged Arabic axis in a real window.
@main
final class ChartAxisWindowTests: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  private let hours = ["11 ص", "1 م", "3 م", "5 م", "7 م", "9 م", "11 م"]
  private let textSize: CGFloat = 36

  func application(_ application: UIApplication,
    didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    let width: CGFloat = UIDevice.current.userInterfaceIdiom == .pad ? 618 : 338
    let values = [39, 66, 38, 38, 78, 77, 38]
    let mark = UserDefaults.standard.string(forKey: "ChartMark") ?? "area"
    let percent = NumberFormatter()
    percent.locale = Locale(identifier: "ar")
    percent.numberStyle = .percent
    let descriptions = values.map { percent.string(from: NSNumber(value: Double($0) / 100))! }
    let series = ChartSeries([
      "mark": mark, "direction": "rtl", "label": "أوقات الازدحام", "xAxisLabel": "الوقت",
      "yAxisLabel": "الإشغال", "low": 0.0, "high": 100.0,
      "points": hours.enumerated().map { i, h in ["label": h, "value": Double(values[i]), "valueLabel": descriptions[i]] },
      "ticks": [0, 50, 100].map { ["value": Double($0), "label": "\($0)"] }
    ])
    let descriptor = series.makeChartDescriptor()
    precondition(descriptor.series.first?.dataPoints.count == hours.count)
    precondition((descriptor.xAxis as? AXCategoricalDataAxisDescriptor)?.categoryOrder == hours)
    let font = Font.system(size: textSize)
    let chart = SystemChart(series: series, color: .blue, font: font)
      .frame(width: width, height: 184)
      .padding(24)
      .background(Color.white)
      .environment(\.locale, Locale(identifier: "ar"))
      .environment(\.colorScheme, .light)
    let host = UIHostingController(rootView: chart)
    let parent = UIViewController()
    let window = UIWindow(frame: UIScreen.main.bounds)
    window.overrideUserInterfaceStyle = .light
    self.window = window
    window.rootViewController = parent
    window.makeKeyAndVisible()
    parent.addChild(host)
    parent.view.addSubview(host.view)
    host.view.frame = CGRect(x: (parent.view.bounds.width - width - 48) / 2, y: 90, width: width + 48, height: 232)
    host.didMove(toParent: parent)
    DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [self] in
      precondition(host.view.window === window)
      let destination = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let image = UIGraphicsImageRenderer(bounds: host.view.bounds, format: format).image { _ in
        precondition(host.view.drawHierarchy(in: host.view.bounds, afterScreenUpdates: true))
      }
      try! image.pngData()!.write(to: destination.appendingPathComponent("chart.png"))
      for (index, hour) in hours.enumerated() {
        let label = Text(verbatim: hour).font(font).fixedSize().foregroundStyle(Color.black)
          .padding(5).background(Color.white).environment(\.layoutDirection, .rightToLeft)
        let reference = ImageRenderer(content: label)
        reference.scale = 1
        try! reference.uiImage!.pngData()!.write(to: destination.appendingPathComponent("label-\(index).png"))
      }
      let result: [String: Any] = ["chartWidth": width, "viewportWidth": window.bounds.width,
        "category": window.traitCollection.preferredContentSizeCategory.rawValue,
        "audioValues": descriptor.series[0].dataPoints.count, "categories": hours,
        "mark": mark, "valueLabels": descriptions,
        "inWindow": host.view.window === window]
      try! JSONSerialization.data(withJSONObject: result).write(to: destination.appendingPathComponent("window.json"))
    }
    return true
  }
}

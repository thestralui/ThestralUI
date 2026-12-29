import Accessibility
import Charts
import SwiftUI

@main
struct SystemChartTests {
  @MainActor
  static func main() throws {
    let output = CommandLine.arguments.dropFirst().first.map { URL(fileURLWithPath: $0, isDirectory: true) }
    var config: [String: Any] = [
      "explicitDomain": true, "yAxisPosition": "leading", "label": "Busy hours", "summary": "Busiest at noon", "direction": "rtl",
      "xAxisLabel": "Time", "yAxisLabel": "Visits", "low": -2.0, "high": 12.0,
      "points": [["label": "Morning", "value": -2.0, "valueLabel": "−2 visits"],
                 ["label": "Noon", "value": 12.0, "valueLabel": "12 visits"]],
      "ticks": [["label": "−2", "value": -2.0], ["label": "12", "value": 12.0]]
    ]
    let descriptor = ChartSeries([:]).makeChartDescriptor()
    for mark in ["bar", "line", "area", "point"] {
      config["mark"] = mark
      let series = ChartSeries(config)
      series.updateChartDescriptor(descriptor)
      precondition(descriptor.title == "Busy hours" && descriptor.summary == "Busiest at noon")
      precondition(descriptor.contentDirection == .rightToLeft)
      let axis = descriptor.xAxis as! AXCategoricalDataAxisDescriptor
      precondition(axis.title == "Time" && axis.categoryOrder == ["Morning", "Noon"])
      let y = descriptor.yAxis!
      precondition(y.title == "Visits" && y.range == -2...12 && y.gridlinePositions == [-2, 12])
      precondition(y.valueDescriptionProvider(12) == "12")
      let audio = descriptor.series[0]
      precondition(audio.isContinuous == (mark == "line" || mark == "area"))
      precondition(audio.dataPoints.map(\.label) == ["−2 visits", "12 visits"])
      let renderer = ImageRenderer(content: SystemChart(series: series, color: .blue, font: .caption)
        .frame(width: 320, height: 184).padding(12).background(Color.white).environment(\.colorScheme, .light))
      renderer.scale = 2
      let image = renderer.uiImage!
      precondition(image.size == CGSize(width: 344, height: 208))
      if mark == "area" {
        let graph = image.cgImage!
        let w = graph.width, h = graph.height
        var pixels = [UInt8](repeating: 0, count: w * h * 4)
        let context = CGContext(data: &pixels, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
          space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        context.draw(graph, in: CGRect(x: 0, y: 0, width: w, height: h))
        let solid = stride(from: 0, to: pixels.count, by: 4).filter { Int(pixels[$0 + 2]) - Int(pixels[$0]) > 180 }
        precondition(solid.count > w * h / 20, "A stock AreaMark fills the plot down to the baseline")
        for column in [w / 3, w / 2, 2 * w / 3] {
          let rows = (0..<h).filter { row in
            let offset = 4 * (row * w + column)
            return Int(pixels[offset + 2]) - Int(pixels[offset]) > 180
          }
          precondition(!rows.isEmpty && rows.last! - rows.first! + 1 == rows.count,
            "A single series must have one contiguous fill without a separate line")
        }
      }
      if let output {
        try image.pngData()!.write(to: output.appendingPathComponent("\(mark).png"))
        let fields: [String: Any] = [
          "title": descriptor.title ?? "", "summary": descriptor.summary ?? "",
          "xAxis": axis.title, "categories": axis.categoryOrder, "yAxis": y.title,
          "range": [y.range.lowerBound, y.range.upperBound], "ticks": y.gridlinePositions,
          "rightToLeft": descriptor.contentDirection == .rightToLeft,
          "continuous": audio.isContinuous, "descriptions": audio.dataPoints.map { $0.label ?? "" }
        ]
        try JSONSerialization.data(withJSONObject: fields, options: [.prettyPrinted, .sortedKeys])
          .write(to: output.appendingPathComponent("\(mark).json"))
      }
      print("\(mark) renders, exposes localized values and supplies the expected audio graph.")
    }
    config["mark"] = "bar"
    for dark in [false, true] {
      let bg = dark ? [39, 38, 40] : [255, 255, 255]
      let background = Color(red: Double(bg[0]) / 255, green: Double(bg[1]) / 255, blue: Double(bg[2]) / 255)
      let renderer = ImageRenderer(content: SystemChart(series: ChartSeries(config), color: .blue, font: .caption)
        .frame(width: 320, height: 184).padding(12).background(background).environment(\.colorScheme, dark ? .dark : .light))
      renderer.scale = 2
      let image = renderer.uiImage!, cg = image.cgImage!
      var pixels = [UInt8](repeating: 0, count: cg.width * cg.height * 4)
      let context = CGContext(data: &pixels, width: cg.width, height: cg.height, bitsPerComponent: 8, bytesPerRow: cg.width * 4,
        space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
      context.draw(cg, in: CGRect(x: 0, y: 0, width: cg.width, height: cg.height))
      var colors: [Int: Int] = [:]
      // The RTL chart's y-axis is outside the plot at the trailing pixel edge.
      for row in 0..<cg.height {
        for col in (cg.width * 92 / 100)..<cg.width {
          let p = 4 * (row * cg.width + col)
          let r = Int(pixels[p]), g = Int(pixels[p + 1]), b = Int(pixels[p + 2])
          if abs(r - bg[0]) > 20 { colors[r << 16 | g << 8 | b, default: 0] += 1 }
        }
      }
      let ink = colors.max { $0.value < $1.value }!.key
      let rgb = [ink >> 16, ink >> 8 & 255, ink & 255]
      func luminance(_ c: [Int]) -> Double {
        let values = c.map { raw in
          let s = Double(raw) / 255
          return s <= 0.04045 ? s / 12.92 : pow((s + 0.055) / 1.055, 2.4)
        }
        return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722
      }
      let a = luminance(bg), b = luminance(rgb)
      let contrast = (max(a, b) + 0.05) / (min(a, b) + 0.05)
      precondition(contrast >= 4.5, "Caption-sized chart axis labels must meet 4.5:1, got \(contrast) with \(rgb), background \(bg)")
      let appearance = dark ? "dark" : "light"
      if let output {
        try image.pngData()!.write(to: output.appendingPathComponent("axis-\(appearance).png"))
        try JSONSerialization.data(withJSONObject: ["background": bg, "label": rgb, "contrast": contrast], options: [.prettyPrinted])
          .write(to: output.appendingPathComponent("axis-\(appearance).json"))
      }
      print("\(appearance) chart axis contrast \(contrast), foreground \(rgb), background \(bg).")
    }
    config["points"] = []
    config["direction"] = "ltr"
    let updated = ChartSeries(config)
    updated.updateChartDescriptor(descriptor)
    precondition(descriptor.series[0].dataPoints.isEmpty && descriptor.contentDirection == .leftToRight)
    print("The descriptor updates when the data and reading direction change.")
  }
}

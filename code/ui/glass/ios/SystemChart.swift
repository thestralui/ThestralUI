import Accessibility
import Charts
import SwiftUI

struct ChartSample: Identifiable {
  let id: Int
  let label: String
  let value: Double
  let valueLabel: String
  var category: String { String(id) }
}

struct ChartSeries: AXChartDescriptorRepresentable {
  let mark: String
  let label: String
  let summary: String?
  let xLabel: String
  let yLabel: String
  let rtl: Bool
  let range: ClosedRange<Double>
  let points: [ChartSample]
  let ticks: [Double]
  let tickLabels: [Double: String]

  init(_ config: [String: Any]) {
    mark = config["mark"] as? String ?? "bar"
    label = config["label"] as? String ?? ""
    summary = config["summary"] as? String
    xLabel = config["xAxisLabel"] as? String ?? ""
    yLabel = config["yAxisLabel"] as? String ?? ""
    rtl = config["direction"] as? String == "rtl"
    let low = config["low"] as? Double ?? 0
    let high = config["high"] as? Double ?? 1
    range = low.isFinite && high.isFinite && low < high ? low...high : 0...1
    points = (config["points"] as? [[String: Any]] ?? []).enumerated().compactMap { id, row in
      guard let label = row["label"] as? String, let n = row["value"] as? Double, n.isFinite else { return nil }
      return ChartSample(id: id, label: label, value: n, valueLabel: row["valueLabel"] as? String ?? n.formatted())
    }
    let entries = config["ticks"] as? [[String: Any]] ?? []
    ticks = entries.compactMap { $0["value"] as? Double }
    tickLabels = Dictionary(entries.compactMap { entry -> (Double, String)? in
      guard let n = entry["value"] as? Double, let s = entry["label"] as? String else { return nil }
      return (n, s)
    }, uniquingKeysWith: { first, _ in first })
  }

  func makeChartDescriptor() -> AXChartDescriptor {
    let xAxis = AXCategoricalDataAxisDescriptor(title: xLabel, categoryOrder: points.map(\.label))
    let yAxis = AXNumericDataAxisDescriptor(title: yLabel, range: range, gridlinePositions: ticks) { value in
      points.first(where: { $0.value == value })?.valueLabel ?? tickLabels[value] ?? value.formatted()
    }
    let series = AXDataSeriesDescriptor(name: yLabel, isContinuous: mark == "line" || mark == "area",
      dataPoints: points.map { AXDataPoint(x: $0.label, y: $0.value, label: $0.valueLabel) })
    let descriptor = AXChartDescriptor(title: label, summary: summary, xAxis: xAxis, yAxis: yAxis, series: [series])
    descriptor.contentDirection = rtl ? .rightToLeft : .leftToRight
    return descriptor
  }

  func updateChartDescriptor(_ descriptor: AXChartDescriptor) {
    let next = makeChartDescriptor()
    descriptor.title = next.title
    descriptor.summary = next.summary
    descriptor.xAxis = next.xAxis
    descriptor.yAxis = next.yAxis
    descriptor.series = next.series
    descriptor.contentDirection = next.contentDirection
  }
}

struct SystemChart: View {
  let series: ChartSeries
  let color: Color
  let font: Font

  private func axisLabel(_ value: String) -> some View {
    Text(verbatim: value)
      .font(font)
      .foregroundStyle(Color(uiColor: .label).opacity(0.78))
  }

  @ChartContentBuilder
  private func symbol(_ p: ChartSample) -> some ChartContent {
    let x = PlottableValue.value(series.xLabel, p.category)
    let y = PlottableValue.value(series.yLabel, p.value)
    let base = min(series.range.upperBound, max(series.range.lowerBound, 0))
    switch series.mark {
    case "line":
      if series.points.count == 1 {
        PointMark(x: x, y: y)
      } else {
        LineMark(x: x, y: y)
      }
    case "area":
      if series.points.count == 1 {
        PointMark(x: x, y: y)
      } else {
        if series.range.contains(0) {
          // An unstacked series crosses zero at the same position as its line.
          AreaMark(x: x, y: y, stacking: .unstacked)
            .opacity(0.28)
            .accessibilityHidden(true)
        } else {
          AreaMark(x: x, yStart: .value(series.yLabel, base), yEnd: y)
            .opacity(0.28)
            .accessibilityHidden(true)
        }
        LineMark(x: x, y: y)
      }
    case "point":
      PointMark(x: x, y: y)
    default:
      BarMark(x: x, yStart: .value(series.yLabel, base), yEnd: y, width: .ratio(0.64))
        .cornerRadius(PlatformLayout.chartBarRadius)
    }
  }

  var body: some View {
    Chart(series.points) { p in
      symbol(p)
        .foregroundStyle(color)
        .accessibilityLabel(Text(verbatim: p.label))
        .accessibilityValue(Text(verbatim: p.valueLabel))
    }
    .chartXScale(domain: series.points.map(\.category))
    .chartYScale(domain: series.range)
    .chartXAxis {
      AxisMarks(values: series.points.map(\.category)) { tick in
        if let key = tick.as(String.self), let index = Int(key), series.points.indices.contains(index) {
          AxisValueLabel(collisionResolution: .greedy(minimumSpacing: PlatformLayout.chartAxisSpacing)) {
            axisLabel(series.points[index].label).fixedSize(horizontal: true, vertical: false)
          }
        }
      }
    }
    .chartYAxis {
      AxisMarks(position: .leading, values: series.ticks) { tick in
        AxisGridLine()
        if let value = tick.as(Double.self), let label = series.tickLabels[value] {
          AxisValueLabel { axisLabel(label) }
        }
      }
    }
    .accessibilityLabel(Text(verbatim: series.label))
    .accessibilityChartDescriptor(series)
    .environment(\.layoutDirection, series.rtl ? .rightToLeft : .leftToRight)
  }
}

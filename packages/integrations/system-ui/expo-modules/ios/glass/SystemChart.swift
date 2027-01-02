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
  let explicitDomain: Bool
  let yAxisPosition: String?
  let uniqueLabels: Bool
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
    uniqueLabels = Set(points.map(\.label)).count == points.count
    explicitDomain = config["explicitDomain"] as? Bool == true
    yAxisPosition = config["yAxisPosition"] as? String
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
      tickLabels[value] ?? value.formatted()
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
  let font: Font?
  @ScaledMetric(relativeTo: .caption) private var axisInset = PlatformLayout.chartAxisSpacing

  @ViewBuilder private func axisLabel(_ value: String) -> some View {
    if let font { Text(verbatim: value).font(font).foregroundStyle(Color(uiColor: .label)) }
    else { Text(verbatim: value) }
  }

  @ChartContentBuilder
  private func symbol(_ p: ChartSample) -> some ChartContent {
    let x = PlottableValue.value(series.xLabel, series.uniqueLabels ? p.label : p.category)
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
            .opacity(0.22).accessibilityHidden(true)
        } else {
          AreaMark(x: x, yStart: .value(series.yLabel, base), yEnd: y)
            .opacity(0.22).accessibilityHidden(true)
        }
        LineMark(x: x, y: y)
      }
    case "point":
      PointMark(x: x, y: y)
    default:
      if series.range.contains(0) {
        BarMark(x: x, y: y)
      } else {
        BarMark(x: x, yStart: .value(series.yLabel, base), yEnd: y)
      }
    }
  }

  private var chart: some View {
    Chart(series.points) { p in
      symbol(p)
        .foregroundStyle(color)
        .accessibilityLabel(Text(verbatim: p.label))
        .accessibilityValue(Text(verbatim: p.valueLabel))
    }
    .accessibilityLabel(Text(verbatim: series.label))
    .environment(\.layoutDirection, series.rtl ? .rightToLeft : .leftToRight)
  }

  private func categoryLabel(for key: String) -> String? {
    if series.uniqueLabels { return key }
    guard let index = Int(key), series.points.indices.contains(index) else { return nil }
    return series.points[index].label
  }

  @ViewBuilder private var categories: some View {
    if series.uniqueLabels && font == nil {
      chart
    } else {
      // Where labels repeat, keep a distinct plotting key for every datum.
      chart.chartXAxis {
        AxisMarks { tick in
          AxisGridLine()
          AxisTick()
          if let key = tick.as(String.self), let label = categoryLabel(for: key) {
            // Fit complete labels and let Charts omit overlapping ticks.
            AxisValueLabel(collisionResolution: .greedy(minimumSpacing: PlatformLayout.chartAxisSpacing)) {
              // The lowest value label extends below the plot at large text sizes.
              axisLabel(label).fixedSize(horizontal: true, vertical: false)
                .padding(.top, axisInset)
            }
          }
        }
      }
    }
  }

  @ViewBuilder var body: some View {
    if series.explicitDomain {
      let scaled = categories.chartYScale(domain: series.range)
        .accessibilityChartDescriptor(series)
      if font != nil {
        let position: AxisMarkPosition = series.yAxisPosition == "leading" ? .leading :
          series.yAxisPosition == "trailing" ? .trailing : .automatic
        scaled.chartYAxis {
          AxisMarks(position: position, values: series.ticks) { tick in
            AxisGridLine()
            AxisTick()
            if let value = tick.as(Double.self) {
              AxisValueLabel(collisionResolution: .greedy(minimumSpacing: PlatformLayout.chartAxisSpacing)) {
                axisLabel(series.tickLabels[value] ?? value.formatted()).fixedSize()
              }
            }
          }
        }
        // The upper tick is centered on the plot edge, even at accessibility sizes.
        .padding(.top, axisInset)
      } else if let position = series.yAxisPosition {
        scaled.chartYAxis {
          AxisMarks(position: position == "leading" ? .leading : .trailing, values: series.ticks)
        }
      } else {
        scaled
      }
    } else {
      // Charts' automatic descriptor follows its actual plot domain and grid lines.
      categories
    }
  }
}

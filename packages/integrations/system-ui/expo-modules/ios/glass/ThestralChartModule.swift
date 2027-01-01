import ExpoModulesCore
import SwiftUI
import UIKit

public final class ThestralChartModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralChart")
    View(SystemChartView.self) {
      Prop("configuration") { (view, config: [String: Any]) in view.config = config }
      Prop("chartColor") { (view, color: UIColor?) in view.chartColor = color }
      OnViewDidUpdateProps { (view: SystemChartView) in view.updateChart() }
    }
  }
}

final class SystemChartView: ExpoView {
  var config: [String: Any] = [:]
  var chartColor: UIColor?
  private var content: (UIView & UIContentView)?

  func updateChart() {
    let series = ChartSeries(config)
    // Supplying a scalable font enables whole-label collision handling on both axes.
    let axisFont: Font? = config["adaptiveAxes"] as? Bool == true ? .caption : nil
    let ui = UIHostingConfiguration {
      SystemChart(series: series, color: chartColor.map { Color(uiColor: $0) } ?? .accentColor, font: axisFont)
        .accessibilityIdentifier(config["testID"] as? String ?? "")
    }.margins(.all, .zero)
    if let content {
      content.configuration = ui
    } else {
      let view = ui.makeContentView()
      content = view
      addSubview(view)
    }
    let scheme = config["scheme"] as? String
    overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
    setNeedsLayout()
  }

  override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
    super.traitCollectionDidChange(previousTraitCollection)
    if previousTraitCollection?.preferredContentSizeCategory != traitCollection.preferredContentSizeCategory, !config.isEmpty {
      updateChart()
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content?.frame = bounds
  }
}

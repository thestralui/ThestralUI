import ExpoModulesCore
import SwiftUI

final class GaugeTrackView: ExpoView {
  var configuration: [String: Any] = [:]
  var accent: UIColor?
  private var track: (UIView & UIContentView)?
  private var gaugeLayout = SystemGaugeLayout()

  override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
    super.traitCollectionDidChange(previousTraitCollection)
    if previousTraitCollection?.preferredContentSizeCategory != traitCollection.preferredContentSizeCategory {
      setNeedsLayout()
    }
  }

  func update() {
    let fraction = min(1, max(0, configuration["fraction"] as? Double ?? 0))
    let variant = configuration["variant"] as? String
    let label = configuration["label"] as? String
    let value = configuration["currentValueLabel"] as? String
    let readings = configuration["readings"] as? [[String: Any]]
    let spacing = CGFloat(configuration["spacing"] as? Double ?? .zero)
    let direction: LayoutDirection = configuration["direction"] as? String == "rtl" ? .rightToLeft : .leftToRight
    let scheme = configuration["scheme"] as? String
    overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
    let content = UIHostingConfiguration {
      let gauge = Group {
        if let readings {
          SystemGaugeStack(readings: readings, spacing: spacing)
        } else {
          SystemGauge(value: fraction, variant: variant, label: label, currentValueLabel: value)
        }
      }.environment(\.layoutDirection, direction)
      if let accent {
        gauge.foregroundStyle(Color(uiColor: accent)).tint(Color(uiColor: accent))
      } else {
        gauge
      }
    }.margins(.all, .zero)
    if let track {
      track.configuration = content
    } else {
      let view = content.makeContentView()
      view.isUserInteractionEnabled = false
      track = view
      addSubview(view)
    }
    // Individual readings use the React accessibility wrapper. A group
    // exposes one SwiftUI accessibility element for each displayed range.
    track?.accessibilityElementsHidden = readings == nil
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let track else { return }
    track.frame = bounds
    guard window != nil, bounds.width > 0 else { return }
    track.layoutIfNeeded()
    let circular = configuration["label"] == nil && configuration["variant"] as? String == "circular"
    let minimum = CGFloat(configuration["minHeight"] as? Double ?? 0)
    guard let height = gaugeLayout.measure(track, circular: circular, minimum: minimum) else { return }
    setStyleSize(nil, height: NSNumber(value: Double(height)))
  }
}

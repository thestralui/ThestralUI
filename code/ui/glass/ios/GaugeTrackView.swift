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
    let direction: LayoutDirection = configuration["direction"] as? String == "rtl" ? .rightToLeft : .leftToRight
    overrideUserInterfaceStyle = configuration["scheme"] as? String == "dark" ? .dark : .light
    let content = UIHostingConfiguration {
      SystemGauge(value: fraction, variant: variant)
        .tint(Color(uiColor: accent ?? .systemBlue))
        .environment(\.layoutDirection, direction)
    }.margins(.all, .zero)
    if let track {
      track.configuration = content
    } else {
      let view = content.makeContentView()
      view.isUserInteractionEnabled = false
      view.accessibilityElementsHidden = true
      track = view
      addSubview(view)
    }
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let track else { return }
    track.frame = bounds
    guard window != nil, bounds.width > 0 else { return }
    track.layoutIfNeeded()
    guard let height = gaugeLayout.measure(track, circular: configuration["variant"] as? String == "circular") else { return }
    setStyleSize(nil, height: NSNumber(value: Double(height)))
  }
}

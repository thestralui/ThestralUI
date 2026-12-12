import SwiftUI

struct SystemGauge: View {
  var value: Double
  var variant: String?
  var body: some View {
    let gauge = SwiftUI.Gauge(value: value) { EmptyView() }
    switch variant {
    case "circular": gauge.gaugeStyle(.accessoryCircularCapacity)
    case "capacity": gauge.gaugeStyle(.accessoryLinearCapacity)
    default: gauge.gaugeStyle(.linearCapacity)
    }
  }
}

/// SwiftUI's linear gauge grows with Dynamic Type. Its circular gauge has a fixed
/// platform diameter, which can also exceed the provisional React Native frame.
struct SystemGaugeLayout {
  private var lastHeight: CGFloat?

  mutating func measure(_ content: UIView, circular: Bool) -> CGFloat? {
    let fit = circular
      ? content.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
      : content.systemLayoutSizeFitting(
          CGSize(width: content.bounds.width, height: .zero),
          withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel)
    guard fit.height > 0, !circular || fit.width > 0 else { return nil }
    let height = circular ? max(PlatformLayout.circularGaugeSize, ceil(max(fit.width, fit.height))) : max(PlatformLayout.linearGaugeHeight, ceil(fit.height))
    guard height != lastHeight else { return nil }
    lastHeight = height
    return height
  }
}

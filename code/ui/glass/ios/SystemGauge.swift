import SwiftUI

struct SystemGaugeStack: View {
  let readings: [[String: Any]]
  let spacing: CGFloat

  var body: some View {
    VStack(alignment: .leading, spacing: spacing) {
      ForEach(readings.indices, id: \.self) { index in
        let reading = readings[index]
        let label = reading["label"] as? String ?? ""
        let value = reading["currentValueLabel"] as? String ?? ""
        SystemGauge(value: min(1, max(0, reading["fraction"] as? Double ?? 0)),
                    variant: reading["variant"] as? String, label: label, currentValueLabel: value)
          .accessibilityElement(children: .ignore)
          .accessibilityLabel(Text(label))
          .accessibilityValue(Text(value))
          .accessibilityIdentifier(reading["testID"] as? String ?? "")
      }
    }
  }
}

struct SystemGauge: View {
  var value: Double
  var variant: String?
  var label: String?
  var currentValueLabel: String?

  var body: some View {
    if let label {
      VStack(alignment: .leading, spacing: PlatformLayout.gaugeLabelGap) {
        HStack {
          Text(label).font(.subheadline.weight(.medium))
          Spacer()
          if let currentValueLabel { Text(currentValueLabel).font(.footnote) }
        }
        indicator.labelsHidden()
      }
    } else {
      indicator
    }
  }

  @ViewBuilder private var indicator: some View {
    // Accessory styles can display their label even under labelsHidden().
    // The shared SwiftUI header above already carries the title and value.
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

  mutating func measure(_ content: UIView, circular: Bool, minimum: CGFloat = 0) -> CGFloat? {
    let fit = circular
      ? content.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
      : content.systemLayoutSizeFitting(
          CGSize(width: content.bounds.width, height: .zero),
          withHorizontalFittingPriority: .required, verticalFittingPriority: .fittingSizeLevel)
    guard fit.height > 0, !circular || fit.width > 0 else { return nil }
    let height = circular ? max(PlatformLayout.circularGaugeSize, ceil(max(fit.width, fit.height))) : max(minimum, PlatformLayout.linearGaugeHeight, ceil(fit.height))
    guard height != lastHeight else { return nil }
    lastHeight = height
    return height
  }
}

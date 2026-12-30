import UIKit

@main
struct SegmentFittingTests {
  @MainActor static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    let host = SystemInputContent()
    window.addSubview(host)
    let titles = ["الكل", "الطعام", "الأجواء"]
    let options = titles.enumerated().map { ["label": $0.element, "value": String($0.offset)] }
    func label(_ title: String, in view: UIView) -> UILabel? {
      if let label = view as? UILabel, label.text == title { return label }
      for child in view.subviews {
        if let match = label(title, in: child) { return match }
      }
      return nil
    }
    var checks = 0
    for direction in ["rtl", "ltr", "rtl"] {
      for category in [UIContentSizeCategory.large, .accessibilityExtraExtraExtraLarge, .large] {
        window.traitOverrides.preferredContentSizeCategory = category
        window.updateTraitsIfNeeded()
        for weight in [nil, "600", "800", nil] as [String?] {
          var config: [String: Any] = ["kind": "segments", "options": options, "direction": direction]
          if let weight {
            config["typography"] = ["family": "System", "size": 15, "weight": weight,
                                    "lineHeight": 19, "letterSpacing": 0, "textStyle": "subheadline"]
          }
          for selection in [0, 2, 1] {
            config["value"] = String(selection)
            host.apply(config)
            let segments = host.widget as! UISegmentedControl
            let stock = UISegmentedControl(items: titles)
            window.addSubview(stock)
            stock.translatesAutoresizingMaskIntoConstraints = false
            NSLayoutConstraint.activate([
              stock.centerXAnchor.constraint(equalTo: host.centerXAnchor),
              stock.centerYAnchor.constraint(equalTo: host.centerYAnchor),
              stock.widthAnchor.constraint(equalTo: host.widthAnchor),
              stock.heightAnchor.constraint(equalTo: host.heightAnchor),
            ])
            defer { stock.removeFromSuperview() }
            stock.semanticContentAttribute = direction == "rtl" ? .forceRightToLeft : .forceLeftToRight
            for state: UIControl.State in [.normal, .selected, .disabled, .highlighted] {
              let attributes = segments.titleTextAttributes(for: state)
              if weight == nil {
                precondition(attributes?[.font] == nil && attributes?[.foregroundColor] == nil)
              } else {
                let token = ControlTypography(config["typography"] as? [String: Any])!
                let font = attributes?[.font] as! UIFont
                precondition(font == token.font(for: window.traitCollection))
                stock.setTitleTextAttributes(attributes, for: state)
              }
            }
            stock.selectedSegmentIndex = selection
            for width: CGFloat in [370, 810, 370, 220, 370] {
              host.frame = CGRect(x: 0, y: 0, width: width, height: 64)
              host.setNeedsLayout()
              host.layoutIfNeeded()
              window.layoutIfNeeded()
              stock.layoutIfNeeded()
              segments.layoutIfNeeded()
              precondition(segments.superview === host && segments.frame == stock.frame)
              precondition(segments.numberOfSegments == titles.count && segments.selectedSegmentIndex == selection)
              precondition(segments.selectedSegmentTintColor == stock.selectedSegmentTintColor)
              precondition(!segments.apportionsSegmentWidthsByContent)
              for (index, title) in titles.enumerated() {
                precondition(segments.widthForSegment(at: index) == stock.widthForSegment(at: index))
                precondition(segments.contentOffsetForSegment(at: index) == stock.contentOffsetForSegment(at: index))
                let actual = label(title, in: segments)!
                let expected = label(title, in: stock)!
                let box = actual.convert(actual.bounds, to: segments)
                let reference = expected.convert(expected.bounds, to: stock)
                precondition(box == reference, "Title \(title) at \(width) pt uses \(box) instead of UIKit's \(reference)")
                precondition(actual.font == expected.font && actual.lineBreakMode == expected.lineBreakMode)
                precondition(actual.intrinsicContentSize == expected.intrinsicContentSize)
                checks += 1
              }
            }
          }
        }
      }
    }
    print("Compared", checks, "Arabic labels to stock UIKit across widths, sizes, weights, selection and direction changes.")
  }
}

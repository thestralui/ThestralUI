import UIKit

@main
struct SegmentFittingTests {
  @MainActor
  static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    let host = SystemInputContent()
    window.addSubview(host)
    let titles = ["الكل", "الطعام", "الأجواء"]
    let options = titles.enumerated().map { ["label": $0.element, "value": String($0.offset)] }
    var config: [String: Any] = [
      "kind": "segments", "value": "0", "options": options, "fullWidth": true,
      "typography": ["family": "System", "size": 15, "weight": "600",
                     "lineHeight": 19, "letterSpacing": 0, "textStyle": "subheadline"]
    ]
    func layout(_ width: CGFloat) -> UISegmentedControl {
      host.frame = CGRect(x: 0, y: 0, width: width, height: 64)
      host.setNeedsLayout()
      host.layoutIfNeeded()
      let segments = host.widget as! UISegmentedControl
      segments.layoutIfNeeded()
      return segments
    }
    func label(_ title: String, in view: UIView) -> UILabel? {
      if let label = view as? UILabel, label.text == title { return label }
      for child in view.subviews {
        if let match = label(title, in: child) { return match }
      }
      return nil
    }
    func verifyTitles(in segments: UISegmentedControl, indices: [Int]) {
      for index in indices {
        let text = label(titles[index], in: segments)!
        let frame = text.convert(text.bounds, to: host)
        precondition(frame.minX >= 0 && frame.maxX <= host.bounds.width,
                     "Segment \(index) extends beyond the \(host.bounds.width) pt viewport: \(frame)")
        precondition(text.bounds.width + 0.01 >= text.intrinsicContentSize.width,
                     "The full title must fit at the configured font size")
      }
    }
    for direction in ["rtl", "ltr"] {
      config["direction"] = direction
      config["value"] = "0"
      window.traitOverrides.preferredContentSizeCategory = .large
      window.updateTraitsIfNeeded()
      host.apply(config)
      let segments = layout(370)
      precondition(!segments.apportionsSegmentWidthsByContent && segments.bounds.width == 370)
      verifyTitles(in: segments, indices: [0, 1, 2])

      precondition(segments.contentOffsetForSegment(at: 1) == .zero,
                   "Default text should keep native positioning after a size change")
      window.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
      window.updateTraitsIfNeeded()
      _ = layout(370)
      print(direction, "AX5, 370 pt viewport, control width", segments.bounds.width)
      verifyTitles(in: segments, indices: [0, 1, 2])
      precondition(segments.bounds.width == 370)
      // The final Arabic stroke sits below the nominal font's descent. Its
      // native selection needs vertical room as well as a complete label.
      let font = segments.titleTextAttributes(for: .normal)![.font] as! UIFont
      precondition(segments.contentOffsetForSegment(at: 1).height < 0,
                   "The Food descender must be centered within its selection")
      precondition(segments.bounds.height > ceil(font.lineHeight) + PlatformLayout.accessoryGap,
                   "A tight native capsule lets the descender paint onto the surrounding track")

      _ = layout(810)
      precondition(!segments.apportionsSegmentWidthsByContent && segments.bounds.width == 810)
      _ = layout(370)
      verifyTitles(in: segments, indices: [0, 1, 2])

      for value in [0, 2] {
        config["value"] = String(value)
        host.apply(config)
        _ = layout(220)
        precondition(segments.bounds.width > 220 && segments.selectedSegmentIndex == value)
        verifyTitles(in: segments, indices: [value])
      }
      _ = layout(370)
      verifyTitles(in: segments, indices: [0, 1, 2])
    }
    var style = config["typography"] as! [String: Any]
    style["weight"] = "800"
    config["typography"] = style
    for direction in ["rtl", "ltr"] {
      config["direction"] = direction
      host.apply(config)
      let segments = layout(370)
      print(direction, "AX5 Bold Text, 370 pt viewport, control width", segments.bounds.width)
      verifyTitles(in: segments, indices: [0, 1, 2])
      precondition(segments.bounds.width == 370)
      let widths = (0..<segments.numberOfSegments).map { segments.widthForSegment(at: $0) }
      precondition(widths.allSatisfy { $0 >= PlatformLayout.minimumHitTarget })
      _ = layout(810)
      precondition(!segments.apportionsSegmentWidthsByContent)
      precondition((0..<segments.numberOfSegments).allSatisfy { segments.widthForSegment(at: $0) == 0 })
      _ = layout(220)
      precondition(segments.bounds.width > 220)
      verifyTitles(in: segments, indices: [segments.selectedSegmentIndex])
    }
    for direction in ["ltr", "rtl", "ltr"] {
      config["value"] = "0"
      config["direction"] = direction
      host.apply(config)
      let segments = layout(220)
      print(direction, "selected logical first", segments.convert(segments.bounds, to: host))
      verifyTitles(in: segments, indices: [0])
    }
    print("Passed full Arabic titles, RTL and LTR selection, standard type, maximum type and viewport changes.")
  }
}

import UIKit

@main
struct SegmentVisibilityTests {
  @MainActor static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    let host = SystemInputContent()
    window.addSubview(host)
    window.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
    window.updateTraitsIfNeeded()
    var failures = 0

    func label(_ title: String, in view: UIView) -> UILabel? {
      if let label = view as? UILabel, label.text == title { return label }
      for child in view.subviews {
        if let match = label(title, in: child) { return match }
      }
      return nil
    }
    let reference = UISegmentedControl(items: [])
    window.addSubview(reference)
    reference.translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate([
      reference.centerXAnchor.constraint(equalTo: host.centerXAnchor),
      reference.centerYAnchor.constraint(equalTo: host.centerYAnchor),
      reference.widthAnchor.constraint(equalTo: host.widthAnchor),
      reference.heightAnchor.constraint(equalTo: host.heightAnchor),
    ])
    var previousTitles = [String]()
    var previousFont: UIFont?
    func check(_ titles: [String], direction: String, width: CGFloat, fullWidth: Bool,
               value: Int, visible: [Int], typography: [String: Any]) {
      host.frame.size = CGSize(width: width, height: 64)
      let options = titles.enumerated().map { ["value": String($0.offset), "label": $0.element] }
      host.apply(["kind": "segments", "options": options, "value": String(value),
                  "fullWidth": fullWidth, "direction": direction, "typography": typography])
      host.layoutIfNeeded()
      let segments = host.widget as! UISegmentedControl
      segments.layoutIfNeeded()
      precondition(segments.selectedSegmentIndex == value)
      if fullWidth && width == 370 && value == 0 {
        let font = label(titles[value], in: segments)!.font!
        print(direction, "Arabic gallery viewport", width, "control", segments.bounds.width,
              "font", font.fontName, "point size", font.pointSize)
      }
      reference.semanticContentAttribute = direction == "rtl" ? .forceRightToLeft : .forceLeftToRight
      reference.apportionsSegmentWidthsByContent = !fullWidth
      if previousTitles != titles {
        reference.removeAllSegments()
        for (i, title) in titles.enumerated() {
          reference.insertSegment(withTitle: title, at: i, animated: false)
        }
        previousTitles = titles
      }
      reference.selectedSegmentIndex = value
      let font = segments.titleTextAttributes(for: .normal)?[.font] as? UIFont
      if previousFont != font {
        previousFont = font
        for state: UIControl.State in [.normal, .selected, .disabled, .highlighted, [.selected, .highlighted]] {
          reference.setTitleTextAttributes(segments.titleTextAttributes(for: state), for: state)
        }
      }
      window.layoutIfNeeded()
      reference.layoutIfNeeded()
      precondition(segments.frame == reference.frame && segments.superview === host)
      precondition(segments.apportionsSegmentWidthsByContent == reference.apportionsSegmentWidthsByContent)
      for i in visible {
        let title = label(titles[i], in: segments)!
        let native = label(titles[i], in: reference)!
        let frame = title.convert(title.bounds, to: host)
        let expected = native.convert(native.bounds, to: reference)
        if frame != expected || title.font != native.font ||
             title.intrinsicContentSize != native.intrinsicContentSize || title.lineBreakMode != native.lineBreakMode {
          print("FAIL", direction, "viewport", width, "selected", value,
                "label", i, "actual", frame, "stock", expected)
          failures += 1
        }
      }
    }
    let base: [String: Any] = ["family": "System", "size": 15, "weight": "600",
                               "lineHeight": 19, "textStyle": "subheadline"]
    let bold = base.merging(["weight": "800", "baseWeight": "600"]) { _, value in value }
    let long = ["A", "I", "Going to the neighbourhood cinema with the family", "B", "III", "C", "D", "E", "F"]
    let arabic = ["الكل", "الطعام", "الأجواء"]
    for direction in ["rtl", "ltr"] {
      for fullWidth in [false, true] {
        for width: CGFloat in [220, 320, 220] {
          for value in [0, 1, 2, 3, 4, 5, 6, 7, 8, 3] {
            check(long, direction: direction, width: width, fullWidth: fullWidth,
                  value: value, visible: [value], typography: base)
          }
        }
      }
      for value in arabic.indices {
        check(arabic, direction: direction, width: 370, fullWidth: true,
              value: value, visible: Array(arabic.indices), typography: bold)
      }
    }
    let options = arabic.enumerated().map { ["value": String($0.offset), "label": $0.element] }
    for appearance in [UIUserInterfaceStyle.light, .dark] {
      window.overrideUserInterfaceStyle = appearance
      // The control can itself be inside a sheet. UIKit presents the expanded
      // accessibility choices outside the original control's trait hierarchy.
      window.traitOverrides.userInterfaceLevel = .elevated
      window.updateTraitsIfNeeded()
      host.apply(["kind": "segments", "options": options, "value": "0", "fullWidth": true,
                  "direction": "rtl", "typography": bold, "iosSelectionStyle": "highContrast"])
      host.layoutIfNeeded()
      let segments = host.widget as! UISegmentedControl
      let foreground = segments.titleTextAttributes(for: .selected)![.foregroundColor] as! UIColor
      precondition(foreground.resolvedColor(with: segments.traitCollection) ==
        UIColor.systemBackground.resolvedColor(with: segments.traitCollection))
      let presentation = window.traitCollection
      precondition(foreground.resolvedColor(with: presentation) ==
        UIColor.label.resolvedColor(with: presentation), "The expanded choice must use the system plate's label")
    }
    print("System Bold Text", UIAccessibility.isBoldTextEnabled, "AX5 selected-title failures", failures)
    if failures != 0 { exit(EXIT_FAILURE) }
  }
}

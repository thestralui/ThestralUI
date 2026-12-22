import UIKit

@main
struct GlassTypographyTests {
  @MainActor
  static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 400, height: 800))
    let button = UIButton(type: .system)
    let input = SystemInputContent()
    window.addSubview(button)
    window.addSubview(input)
    button.frame = window.bounds
    input.frame = window.bounds
    let categories: [UIContentSizeCategory] = [.extraSmall, .large, .extraExtraExtraLarge, .accessibilityExtraExtraExtraLarge]
    let roles: [(String, CGFloat, String, UIFont.TextStyle)] = [
      ("label", 15, "subheadline", .subheadline), ("caption", 12, "caption1", .caption1),
      ("body", 17, "body", .body), ("title", 22, "title2", .title2)
    ]
    print("role,category,tokenCurve,glassTitle,segment,pickerTitle,inlineRow,wheel")
    for (name, size, ramp, style) in roles {
      for category in categories {
        window.traitOverrides.preferredContentSizeCategory = category
        button.updateTraitsIfNeeded()
        input.updateTraitsIfNeeded()
        let values: [String: Any] = ["family": "Avenir Next", "size": size, "weight": "600",
          "lineHeight": size * 1.25, "letterSpacing": 0.25, "textStyle": ramp]
        let font = ControlTypography(values)!
        let expected = UIFontMetrics(forTextStyle: style).scaledValue(for: size, compatibleWith: button.traitCollection)
        var config = button.glassConfiguration(prominent: true, tint: .blue, foreground: nil, typography: font)
        config.title = "Example"
        button.configuration = config
        button.updateConfiguration()
        button.layoutIfNeeded()
        let glass = renderedFont(button.titleLabel!)
        func set(_ kind: String) {
          input.apply(["kind": kind, "value": "a", "options": [["label": "Example", "value": "a"]],
                       "typography": values])
          input.layoutIfNeeded()
        }
        set("segments")
        let segment = input.widget as! UISegmentedControl
        let normal = segment.titleTextAttributes(for: .normal)![.font] as! UIFont
        let selected = segment.titleTextAttributes(for: .selected)![.font] as! UIFont
        segment.layoutIfNeeded()
        let segmentFont = renderedFont(visibleLabel(in: segment, text: "Example")!)
        set("wheel")
        let wheel = input.widget as! UIPickerView
        wheel.layoutIfNeeded()
        let wheelFont = renderedFont(visibleLabel(in: wheel, text: "Example")!)
        set("menu")
        let menu = input.widget as! UIButton
        menu.updateConfiguration()
        menu.layoutIfNeeded()
        let menuFont = renderedFont(menu.titleLabel!)
        set("inline")
        let list = input.widget as! UICollectionView
        list.layoutIfNeeded()
        let cell = list.cellForItem(at: IndexPath(item: 0, section: 0)) as! UICollectionViewListCell
        let content = cell.contentConfiguration as! UIListContentConfiguration
        let row = content.attributedText!.attribute(.font, at: 0, effectiveRange: nil) as! UIFont
        print("\(name),\(category.rawValue),\(expected),\(glass.pointSize),\(segmentFont.pointSize),\(menuFont.pointSize),\(row.pointSize),\(wheelFont.pointSize)")
        for actual in [glass, normal, selected, segmentFont, menuFont, row, wheelFont] {
          precondition(abs(actual.pointSize - expected) <= 0.5 && actual.familyName == "Avenir Next",
                       "Role \(name) in \(category) expected \(expected), got \(actual)")
        }
      }
    }
    // UINavigationBar applies a local Large trait to toolbar items on iOS 26.
    // Text outside the bar follows the window, including after changing it at runtime.
    let bar = UINavigationBar()
    window.addSubview(bar)
    bar.traitOverrides.preferredContentSizeCategory = .large
    let action = UIButton(type: .system)
    bar.addSubview(action)
    action.frame = CGRect(x: 0, y: 0, width: 150, height: 64)
    let label = ControlTypography(["family": "System", "size": 15, "weight": "600", "textStyle": "subheadline"])!
    func apply(_ override: UIContentSizeCategory? = nil) {
      var configuration = action.glassConfiguration(prominent: false, tint: nil, foreground: nil, typography: label, category: override)
      configuration.title = "Save"
      action.configuration = configuration
      action.updateConfiguration()
      action.layoutIfNeeded()
    }
    var changes: [UIContentSizeCategory] = []
    let stopObservation = action.observeWindowTypography {
      changes.append(window.traitCollection.preferredContentSizeCategory)
      apply()
    }
    for category: UIContentSizeCategory in [.extraSmall, .large, .extraExtraExtraLarge, .accessibilityExtraExtraExtraLarge] {
      window.traitOverrides.preferredContentSizeCategory = category
      window.updateTraitsIfNeeded()
      action.updateTraitsIfNeeded()
      precondition(changes.last == category, "A window-only category change must update the button")
      let expected = UIFontMetrics(forTextStyle: .subheadline).scaledValue(for: 15, compatibleWith: window.traitCollection)
      precondition(action.traitCollection.preferredContentSizeCategory == .large)
      precondition(abs(renderedFont(action.titleLabel!).pointSize - expected) <= 0.5)
      print("Toolbar Save: \(category.rawValue) \(renderedFont(action.titleLabel!).pointSize)")
    }
    let observedCategories = changes
    stopObservation?()
    window.traitOverrides.preferredContentSizeCategory = .extraSmall
    window.updateTraitsIfNeeded()
    precondition(changes == observedCategories, "Detached controls must stop listening to the old window")
    apply(.accessibilityExtraExtraExtraLarge)
    let explicit = UITraitCollection(preferredContentSizeCategory: .accessibilityExtraExtraExtraLarge)
    precondition(abs(renderedFont(action.titleLabel!).pointSize - label.font(for: explicit).pointSize) <= 0.5)
    let cap = ControlTypography(["family": "System", "size": 15, "weight": "500",
      "textStyle": "body", "maxFontSizeMultiplier": 1.5])!
    precondition(cap.font(for: UITraitCollection(preferredContentSizeCategory: .accessibilityExtraExtraExtraLarge)).pointSize == 22.5)
  }

  @MainActor
  static func visibleLabel(in view: UIView, text: String) -> UILabel? {
    if let label = view as? UILabel, label.text == text { return label }
    for child in view.subviews {
      if let label = visibleLabel(in: child, text: text) { return label }
    }
    return nil
  }

  @MainActor
  static func renderedFont(_ label: UILabel) -> UIFont {
    label.attributedText?.attribute(.font, at: 0, effectiveRange: nil) as? UIFont ?? label.font
  }
}

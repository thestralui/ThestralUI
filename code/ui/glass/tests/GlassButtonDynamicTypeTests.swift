import UIKit

@main
struct GlassButtonDynamicTypeTests {
  @MainActor
  static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    window.traitOverrides.preferredContentSizeCategory = .large
    let button = GlassControlButton(type: .system)
    window.addSubview(button)
    button.frame = CGRect(x: 0, y: 0, width: 320, height: 80)
    let roles: [(String, CGFloat, String, UIFont.TextStyle, CGFloat)] = [
      ("System", 15, "subheadline", .subheadline, 2),
      ("Avenir Next", 15, "subheadline", .subheadline, 2),
      ("System", 11, "caption2", .caption2, 0),
      ("System", 12, "subheadline", .subheadline, 0),
    ]
    for (family, size, role, style, cap) in roles {
      let token = ControlTypography(["family": family, "size": size, "weight": "600",
                                    "textStyle": role, "maxFontSizeMultiplier": cap])!
      var configuration = button.glassConfiguration(prominent: false, tint: .black, foreground: .white, typography: token, category: nil)
      configuration.title = "View gallery"
      button.setGlassConfiguration(configuration, highlightedTint: nil)
      button.updateConfiguration()
      button.layoutIfNeeded()
      guard let label = button.titleLabel, label.adjustsFontForContentSizeCategory else {
        print("FAIL: the native glass title did not opt into Dynamic Type")
        exit(1)
      }

      // Give the resolved font to a second native label. UIKit must be able to
      // rescale the font on its own, without a new configuration from React.
      let sample = UILabel()
      sample.adjustsFontForContentSizeCategory = true
      sample.font = configuration.titleTextAttributesTransformer?(AttributeContainer()).uiKit.font
      window.addSubview(sample)
      for category: UIContentSizeCategory in [.extraSmall, .large, .accessibilityExtraExtraExtraLarge, .large] {
        window.traitOverrides.preferredContentSizeCategory = category
        window.updateTraitsIfNeeded()
        sample.updateTraitsIfNeeded()
        button.updateTraitsIfNeeded()
        button.updateConfiguration()
        button.setNeedsLayout()
        button.layoutIfNeeded()
        let scaled = UIFontMetrics(forTextStyle: style).scaledValue(for: size, compatibleWith: window.traitCollection)
        let expected = cap > 0 ? min(scaled, size * cap) : scaled
        guard let rendered = label.attributedText, rendered.length > 0,
              let titleFont = rendered.attribute(.font, at: 0, effectiveRange: nil) as? UIFont,
              abs(titleFont.pointSize - expected) <= 0.5,
              abs(label.font.pointSize - expected) <= 0.5,
              titleFont.familyName == (family == "System" ? UIFont.systemFont(ofSize: size).familyName : family)
        else {
          print("FAIL: the native title and its attributed run lost their family or capped size")
          exit(1)
        }
        if cap == 2 && category != .extraSmall {
          precondition(sample.font.pointSize == (category == .large ? 15 : 30))
        }
        guard abs(sample.font.pointSize - expected) <= 0.5 else {
          print("FAIL: \(family), \(category.rawValue), expected \(expected), received \(sample.font.pointSize)")
          exit(1)
        }
        print("\(family) \(role), \(category.rawValue), label \(label.font.pointSize) pt, attributed run \(titleFont.pointSize) pt, sample \(sample.font.pointSize) pt")
      }
      sample.removeFromSuperview()
    }
  }
}

import UIKit

extension UIView {
  // A navigation bar can clamp its own trait to Large. A text role follows the window
  // supplying the app's RN text, including a scene-specific Dynamic Type preference.
  func controlTypographyTraits(category: UIContentSizeCategory? = nil) -> UITraitCollection {
    guard let preference = category ?? window?.traitCollection.preferredContentSizeCategory,
          preference != .unspecified, preference != traitCollection.preferredContentSizeCategory else { return traitCollection }
    if #available(iOS 17, *) {
      return traitCollection.modifyingTraits { $0.preferredContentSizeCategory = preference }
    }
    return UITraitCollection(traitsFrom: [traitCollection, UITraitCollection(preferredContentSizeCategory: preference)])
  }

  func observeWindowTypography(_ change: @escaping () -> Void) -> (() -> Void)? {
    guard let window else { return nil }
    if #available(iOS 17, *) {
      let registration = window.registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) {
        (_: UIWindow, _: UITraitCollection) in change()
      }
      return { [weak window] in window?.unregisterForTraitChanges(registration) }
    }
    let center = NotificationCenter.default
    let observer = center.addObserver(forName: UIContentSizeCategory.didChangeNotification, object: nil, queue: .main) { _ in change() }
    return { center.removeObserver(observer) }
  }
}

struct ControlTypography: Equatable {
  let family: String
  let size: CGFloat
  let weight: UIFont.Weight
  private let baseWeight: UIFont.Weight?
  let lineHeight: CGFloat
  let letterSpacing: CGFloat
  let style: UIFont.TextStyle
  let cap: CGFloat

  init?(_ values: [String: Any]?) {
    guard let values, let size = values["size"] as? NSNumber, size.doubleValue > 0,
          let family = values["family"] as? String,
          let name = values["textStyle"] as? String else { return nil }
    let styles: [String: UIFont.TextStyle] = [
      "caption2": .caption2, "caption1": .caption1, "footnote": .footnote, "subheadline": .subheadline,
      "callout": .callout, "body": .body, "headline": .headline, "title3": .title3, "title2": .title2,
      "title1": .title1, "largeTitle": .largeTitle
    ]
    guard let style = styles[name] else { return nil }
    self.style = style
    self.family = family
    self.size = CGFloat(size.doubleValue)
    func fontWeight(_ value: Any?) -> UIFont.Weight? {
      guard let number = (value as? NSNumber)?.intValue ?? Int(value as? String ?? "") else { return nil }
      let weights: [UIFont.Weight] = [.ultraLight, .thin, .light, .regular, .medium, .semibold, .bold, .heavy, .black]
      return weights[min(8, max(0, (number + 50) / 100 - 1))]
    }
    weight = fontWeight(values["weight"]) ?? .regular
    baseWeight = fontWeight(values["baseWeight"])
    cap = CGFloat((values["maxFontSizeMultiplier"] as? NSNumber)?.doubleValue ?? 0)
    lineHeight = CGFloat((values["lineHeight"] as? NSNumber)?.doubleValue ?? .zero)
    letterSpacing = CGFloat((values["letterSpacing"] as? NSNumber)?.doubleValue ?? .zero)
  }

  private func baseFont(at points: CGFloat) -> UIFont {
    let systemWeight = UIAccessibility.isBoldTextEnabled ? baseWeight ?? weight : weight
    let system = UIFont.systemFont(ofSize: points, weight: systemWeight)
    switch family.lowercased() {
    case "", "system", "system-ui", "ui-sans-serif", "sans-serif": return system
    case "ui-rounded", "ui-serif", "ui-monospace":
      let design: UIFontDescriptor.SystemDesign = family == "ui-rounded" ? .rounded : family == "ui-serif" ? .serif : .monospaced
      return system.fontDescriptor.withDesign(design).map { UIFont(descriptor: $0, size: points) } ?? system
    default:
      let name = UIFont(name: family, size: points)?.familyName ?? family
      guard !UIFont.fontNames(forFamilyName: name).isEmpty else { return system }
      let descriptor = UIFontDescriptor(fontAttributes: [.family: name, .traits: [UIFontDescriptor.TraitKey.weight: weight]])
      return UIFont(descriptor: descriptor, size: points)
    }
  }

  // Match Fabric's point-size curve in controls that draw their own titles.
  func font(for traits: UITraitCollection) -> UIFont {
    let scaled = UIFontMetrics(forTextStyle: style).scaledValue(for: size, compatibleWith: traits)
    return baseFont(at: cap >= 1 ? min(size * cap, scaled) : scaled)
  }

  // A native button label also needs the text style and the unscaled font so
  // UIKit can respond to Dynamic Type when it owns the title between updates.
  func buttonFont(for traits: UITraitCollection) -> UIFont {
    let metrics = UIFontMetrics(forTextStyle: style)
    let base = baseFont(at: size)
    if cap >= 1 {
      return metrics.scaledFont(for: base, maximumPointSize: size * cap, compatibleWith: traits)
    }
    return metrics.scaledFont(for: base, compatibleWith: traits)
  }

  func attributes(for traits: UITraitCollection) -> [NSAttributedString.Key: Any] {
    let font = font(for: traits)
    let paragraph = NSMutableParagraphStyle()
    paragraph.minimumLineHeight = lineHeight * font.pointSize / size
    paragraph.maximumLineHeight = paragraph.minimumLineHeight
    paragraph.alignment = .natural
    return [.font: font, .kern: letterSpacing, .paragraphStyle: paragraph]
  }

  func apply(to attributes: inout AttributeContainer, using font: UIFont) {
    // Keep UIKit's alignment, colors, writing direction and wrapping.
    attributes.uiKit.font = font
    attributes.uiKit.kern = letterSpacing
    if lineHeight > 0 {
      let paragraph = attributes.uiKit.paragraphStyle?.mutableCopy() as? NSMutableParagraphStyle ?? NSMutableParagraphStyle()
      paragraph.minimumLineHeight = lineHeight * font.pointSize / size
      paragraph.maximumLineHeight = paragraph.minimumLineHeight
      attributes.uiKit.paragraphStyle = paragraph
    }
  }
}


#if compiler(>=6.2)
@available(iOS 26.0, *)
extension UIButton {
  func glassTitleAttributes(foreground: UIColor?, typography: ControlTypography?, category: UIContentSizeCategory?, preserveDisabledTitleColor: Bool = false) -> UIConfigurationTextAttributesTransformer {
    UIConfigurationTextAttributesTransformer { [weak self] original in
      var attributes = original
      if let self, let typography {
        typography.apply(to: &attributes, using: typography.buttonFont(for: self.controlTypographyTraits(category: category)))
      }
      // The system material already highlights during a press. Preserve the chosen ink
      // across that lift. A disabled status title may also carry its own ink.
      if self?.isEnabled == true || preserveDisabledTitleColor, let ink = foreground ?? attributes.foregroundColor {
        attributes.foregroundColor = foreground ?? ink.withAlphaComponent(1)
      }
      return attributes
    }
  }

  func glassConfiguration(prominent: Bool, filled: Bool = false, tint: UIColor?, foreground: UIColor?, materialBackground: UIColor? = nil, typography: ControlTypography? = nil, category: UIContentSizeCategory? = nil, preserveDisabledTitleColor: Bool = false) -> Configuration {
    guard prominent && !filled else {
      traitOverrides.remove(UITraitAccessibilityContrast.self)
      var configuration = filled ? Configuration.filled() : Configuration.glass()
      configuration.baseBackgroundColor = tint
      configuration.baseForegroundColor = foreground
      if !filled, let foreground {
        if tint != nil {
          // Preserve authored tint styling while UIKit tracks selection and highlighting.
          configuration.automaticallyUpdateForSelection = false
        }
        if isSelected {
          let system = configuration.background.backgroundColorTransformer
          let plate = tint ?? .systemBackground
          configuration.background.backgroundColorTransformer = UIConfigurationColorTransformer { [weak self] original in
            // The selected glass plate follows the window accent even with automatic
            // selection styling disabled. Keep the authored or neutral plate when
            // that accent would obscure the symbol through the system highlight.
            if let self, self.isEnabled, self.isSelected, let accent = self.tintColor,
               let ink = foreground.relativeLuminance(in: self.traitCollection),
               let inherited = accent.relativeLuminance(in: self.traitCollection),
               let preferred = plate.relativeLuminance(in: self.traitCollection) {
              func contrast(_ base: CGFloat) -> CGFloat { (max(ink, base) + 0.05) / (min(ink, base) + 0.05) }
              if contrast(inherited) < 4.5 && contrast(preferred) >= 4.5 {
                return plate.resolvedColor(with: self.traitCollection).withAlphaComponent(1)
              }
            }
            return system?(original) ?? original
          }
        }
      }
      if !filled, let materialBackground {
        // UIKit can re-resolve the glass from the presenting screen after navigation.
        // Preserve the requested overlay tint on the system material itself.
        configuration.background.backgroundColor = materialBackground
      } else if !filled && tint == nil && traitCollection.userInterfaceStyle == .dark {
        // The neutral glass lift can reach mid-gray even over a dark canvas. Give the
        // system configuration a dark backing so light titles retain contrast there.
        configuration.background.backgroundColor = UIColor.black.withAlphaComponent(0.55)
      }
      configuration.titleTextAttributesTransformer = glassTitleAttributes(foreground: foreground, typography: typography, category: category, preserveDisabledTitleColor: preserveDisabledTitleColor)
      if let foreground {
        configuration.imageColorTransformer = UIConfigurationColorTransformer { [weak self] original in
          self?.isEnabled == true ? foreground : original
        }
      }
      return configuration
    }

    // UIKit chooses the foreground from the prominent fill and button state.
    // Its increased-contrast treatment also applies to symbols and highlighted titles.
    traitOverrides.accessibilityContrast = .high
    var configuration = Configuration.prominentGlass()
    configuration.titleTextAttributesTransformer = glassTitleAttributes(foreground: nil, typography: typography, category: category)
    let color = tint ?? tintColor ?? .systemBlue
    configuration.baseBackgroundColor = UIColor { traits in
      color.prominentGlassTint(for: traits)
    }
    return configuration
  }
}

private extension UIColor {
  func relativeLuminance(in traits: UITraitCollection) -> CGFloat? {
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, alpha: CGFloat = 0
    guard resolvedColor(with: traits).getRed(&r, green: &g, blue: &b, alpha: &alpha) else { return nil }
    func linear(_ c: CGFloat) -> CGFloat {
      c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
  }

  func prominentGlassTint(for traits: UITraitCollection) -> UIColor {
    let resolved = resolvedColor(with: traits)
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, alpha: CGFloat = 0
    guard resolved.getRed(&r, green: &g, blue: &b, alpha: &alpha) else { return resolved }

    // Prominent actions need a stable base even over photographs. Composite translucent
    // tints onto the system background for this appearance before evaluating the fill.
    let backdrop: CGFloat = traits.userInterfaceStyle == .dark ? 0 : 1
    func opaque(_ component: CGFloat) -> CGFloat {
      min(1, max(0, component)) * alpha + backdrop * (1 - alpha)
    }
    let sr = opaque(r), sg = opaque(g), sb = opaque(b)
    func linear(_ c: CGFloat) -> CGFloat {
      c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
    }
    let red = linear(sr), green = linear(sg), blue = linear(sb)
    let luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue

    // Midtones can composite below 4.5:1 even with UIKit's increased-contrast
    // foreground. Give the system ink headroom while retaining the tint's hue.
    let darkLimit: CGFloat = 0.08, lightLimit: CGFloat = 0.55
    if luminance <= darkLimit || luminance >= lightLimit {
      return UIColor(red: sr, green: sg, blue: sb, alpha: 1)
    }
    let darken = luminance < 0.18
    let mix = darken ? darkLimit / luminance : (lightLimit - luminance) / (1 - luminance)
    func channel(_ component: CGFloat) -> CGFloat {
      let value = darken ? component * mix : component + (1 - component) * mix
      return value <= 0.0031308 ? 12.92 * value : 1.055 * pow(value, 1 / 2.4) - 0.055
    }
    return UIColor(red: channel(red), green: channel(green), blue: channel(blue), alpha: 1)
  }
}
#endif

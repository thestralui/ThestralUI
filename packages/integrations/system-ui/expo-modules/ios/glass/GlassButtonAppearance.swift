import UIKit

// A process chooses the UIKit design at launch. An iOS 26 runtime can use
// the legacy design even though its glass APIs pass availability checks.
let liquidGlassActive: Bool = {
  #if compiler(>=6.2)
  if #available(iOS 26.0, *) {
    let value = Bundle.main.object(forInfoDictionaryKey: "UIDesignRequiresCompatibility")
    let compatibility = (value as? NSNumber)?.boolValue ?? (value as? NSString)?.boolValue ?? false
    return !compatibility
  }
  #endif
  return false
}()

extension UIView {
  // Auto Layout places an intrinsic control on the display's pixel grid. A
  // manually centered face can otherwise fall halfway between two pixels
  // when its size and the surrounding touch target have different parity.
  func centeredControlFrame(_ size: CGSize, intrinsicWidth: CGFloat? = nil) -> CGRect {
    let scale = traitCollection.displayScale
    // Yoga stores dimensions as Float. UIKit can move the title by a pixel
    // if an integral pixel width comes back as a slightly smaller fraction.
    // Yoga subtracts two absolute Float coordinates after rounding the edges.
    // This can lose more precision than a single conversion of the width.
    let extent = window?.bounds.size ?? .zero
    let precision = CGFloat(Float(max(extent.width, extent.height, bounds.width, bounds.height)).ulp)
    func dimension(_ value: CGFloat) -> CGFloat {
      guard scale > 0 else { return value }
      let snapped = (value * scale).rounded() / scale
      return abs(snapped - value) <= precision ? snapped : value
    }
    let size = CGSize(width: dimension(size.width), height: dimension(size.height))
    func origin(_ midpoint: CGFloat, _ length: CGFloat) -> CGFloat {
      guard scale > 0 else { return midpoint - length / 2 }
      // Convert the measurements separately. Subtracting a third of a
      // point first can turn an exact half-pixel tie into a value below it.
      return (midpoint * scale - length * scale / 2).rounded() / scale
    }
    // A stretched button has a manually sized face within its touch target.
    // Keep their centers coincident even when the face is an odd pixel tall.
    let stretched = intrinsicWidth.map { size.width > $0 + precision } ?? false
    let y = stretched ? bounds.midY - size.height / 2 : origin(bounds.midY, size.height)
    return CGRect(origin: CGPoint(x: origin(bounds.midX, size.width), y: y), size: size)
  }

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
    let normalized = family.lowercased()
    switch normalized {
    case "", "system", "system-ui", "ui-sans-serif", "sans-serif": return system
    case "ui-rounded", "ui-serif", "ui-monospace":
      let design: UIFontDescriptor.SystemDesign = normalized == "ui-rounded" ? .rounded : normalized == "ui-serif" ? .serif : .monospaced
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


extension UIButton {
  /// Only expressly requested typography changes the system text attributes.
  func glassConfiguration(prominent: Bool, filled: Bool = false, filterChip: Bool = false, variant: String? = nil,
                          tint: UIColor?, foreground: UIColor?, typography: ControlTypography? = nil,
                          category: UIContentSizeCategory? = nil, selectedTitle: Bool = false) -> Configuration {
    var configuration: Configuration
    var solid = false
    let titleColor = selectedTitle && tint != nil ? foreground : nil
    if variant == "bordered" {
      configuration = .plain()
      configuration.background.strokeWidth = PlatformLayout.buttonOutlineWidth
      // A nil stroke resolves against the live tint, including UIKit dimming.
      configuration.background.strokeColor = tint
    } else if variant == "plain" {
      configuration = .plain()
    } else if variant == "tinted" {
      configuration = .tinted()
    } else if variant == "destructive" {
      solid = true
      configuration = .filled()
      configuration.baseBackgroundColor = .systemRed
    } else if filterChip {
      configuration = .tinted()
      configuration.buttonSize = .small
    } else if filled || variant == "filled" {
      solid = true
      configuration = .filled()
    } else {
      #if compiler(>=6.2)
      if #available(iOS 26, *), liquidGlassActive {
        configuration = prominent ? .prominentGlass() : .glass()
        // Selected glass can substitute the inherited accent for the base
        // background, leaving the paired title color on a different fill.
        if titleColor != nil, let tint {
          configuration.background.backgroundColor = tint
          configuration.background.backgroundColorTransformer = .init { _ in tint }
        }
      } else {
        solid = prominent
        configuration = prominent ? .filled() : tint == nil ? .gray() : .tinted()
      }
      #else
      solid = prominent
      configuration = prominent ? .filled() : tint == nil ? .gray() : .tinted()
      #endif
    }
    if let tint { configuration.baseBackgroundColor = tint }
    if let foreground {
      configuration.baseForegroundColor = foreground
    } else if solid, let tint {
      configuration.baseForegroundColor = readableButtonInk(on: tint)
    }
    // Glass can still invert the title after selection updates are disabled.
    // Apply paired title ink at the same stage as the final font attributes.
    if titleColor != nil { configuration.automaticallyUpdateForSelection = false }
    if typography != nil || titleColor != nil {
      configuration.titleTextAttributesTransformer = .init { [weak self] attributes in
        guard let self else { return attributes }
        var result = attributes
        if let typography {
          typography.apply(to: &result, using: typography.buttonFont(for: controlTypographyTraits(category: category)))
        }
        if let titleColor { result.uiKit.foregroundColor = titleColor }
        return result
      }
    }
    return configuration
  }
}

extension UIButton {
  func pressedConfiguration(_ idle: Configuration, tint: UIColor?) -> Configuration {
    var result = idle
    if let tint {
      result.baseBackgroundColor = tint
      result.background.backgroundColor = tint
      result.background.backgroundColorTransformer = UIConfigurationColorTransformer { _ in tint }
    }
    let ink = readableButtonInk(on: tint ?? idle.baseBackgroundColor, preferred: idle.baseForegroundColor)
    result.baseForegroundColor = ink
    result.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { attributes in
      var next = idle.titleTextAttributesTransformer?(attributes) ?? attributes
      next.uiKit.foregroundColor = ink
      return next
    }
    result.imageColorTransformer = UIConfigurationColorTransformer { _ in ink }
    return result
  }

  private func readableButtonInk(on tint: UIColor?, preferred: UIColor? = nil) -> UIColor {
    // A translucent material transmits the current appearance's surface.
    // Compare the composited ink, including alpha, with that same backing.
    typealias RGB = (CGFloat, CGFloat, CGFloat)
    func composite(_ color: UIColor?, over base: RGB) -> RGB {
      var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
      guard let color, color.resolvedColor(with: traitCollection).getRed(&r, green: &g, blue: &b, alpha: &a) else { return base }
      return (r * a + base.0 * (1 - a), g * a + base.1 * (1 - a), b * a + base.2 * (1 - a))
    }
    func luminance(_ rgb: RGB) -> CGFloat {
      func linear(_ value: CGFloat) -> CGFloat {
        value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
      }
      return 0.2126 * linear(rgb.0) + 0.7152 * linear(rgb.1) + 0.0722 * linear(rgb.2)
    }
    let plate = composite(tint, over: composite(.systemBackground, over: (1, 1, 1)))
    let backing = luminance(plate) + 0.05
    if let preferred {
      let requested = luminance(composite(preferred, over: plate)) + 0.05
      if max(backing, requested) / min(backing, requested) >= 4.5 { return preferred }
    }
    return backing / 0.05 >= 1.05 / backing ? .black : .white
  }
}

extension UIVisualEffectView {
  // Clockwise radii are fitted by the style resolver. UIKit can resize the
  // material a frame before the next JS layout, so also fit its current bounds.
  func applyMaterialCorners(_ values: [Double]) {
    guard values.count == 4, !bounds.isEmpty, values.contains(where: { $0 > 0 }) else {
      layer.mask = nil
      return
    }
    let radii = values.map { $0.isFinite ? max(CGFloat.zero, CGFloat($0)) : .zero }
    let horizontal = max(radii[0] + radii[1], radii[2] + radii[3])
    let vertical = max(radii[0] + radii[3], radii[1] + radii[2])
    let factor = min(1, horizontal > 0 ? bounds.width / horizontal : 1, vertical > 0 ? bounds.height / vertical : 1)
    let r = radii.map { $0 * factor }
    let path = UIBezierPath()
    path.move(to: CGPoint(x: r[0], y: .zero))
    let w = bounds.width, h = bounds.height
    func corner(_ x: CGFloat, _ y: CGFloat, _ radius: CGFloat, _ start: CGFloat) {
      if radius > 0 {
        path.addArc(withCenter: CGPoint(x: x, y: y), radius: radius,
                    startAngle: start, endAngle: start + .pi / 2, clockwise: true)
      } else { path.addLine(to: CGPoint(x: x, y: y)) }
    }
    corner(w - r[1], r[1], r[1], -.pi / 2)
    corner(w - r[2], h - r[2], r[2], .zero)
    corner(r[3], h - r[3], r[3], .pi / 2)
    corner(r[0], r[0], r[0], .pi)
    path.close()
    let shape = layer.mask as? CAShapeLayer ?? CAShapeLayer()
    shape.frame = bounds
    shape.path = path.cgPath
    layer.mask = shape
  }
}

import UIKit

@main
struct GlassButtonContrastTests {
  static func luminance(_ color: UIColor, in traits: UITraitCollection) -> CGFloat {
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
    precondition(color.resolvedColor(with: traits).getRed(&r, green: &g, blue: &b, alpha: &a))
    func channel(_ c: CGFloat) -> CGFloat {
      c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  }

  // Inspect the pixels UIKit draws for the complete control. A template image can
  // report the authored tint on its image view while the glass compositor paints white.
  @MainActor
  static func symbolPixels(in button: UIButton, plate: UIColor, region: CGRect? = nil) -> [[UInt8]] {
    let format = UIGraphicsImageRendererFormat()
    format.scale = 2
    let rendered = UIGraphicsImageRenderer(bounds: button.bounds, format: format).image { canvas in
      plate.setFill()
      canvas.fill(button.bounds)
      button.layer.render(in: canvas.cgContext)
    }.cgImage!
    let w = rendered.width
    let h = rendered.height
    var data = [UInt8](repeating: 0, count: w * h * 4)
    let context = CGContext(data: &data, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4,
                            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    context.draw(rendered, in: CGRect(x: 0, y: 0, width: w, height: h))
    let area = region ?? button.bounds.insetBy(dx: button.bounds.width / 3, dy: button.bounds.height / 3)
    let xRange = max(0, Int(area.minX * format.scale)) ..< min(w, Int(area.maxX * format.scale))
    let yRange = max(0, Int(area.minY * format.scale)) ..< min(h, Int(area.maxY * format.scale))
    return yRange.flatMap { y in
      xRange.map { x in
        let start = (y * w + x) * 4
        return Array(data[start ..< start + 3])
      }
    }
  }

  @MainActor
  static func checkSelectedGlassPalette(in window: UIWindow) {
    guard liquidGlassActive else { return }
    let button = GlassControlButton(type: .system)
    window.addSubview(button)
    defer { button.removeFromSuperview() }
    button.frame = window.bounds
    button.isSelected = true
    // The light and dark blue themes supply both colors for selected titles.
    // Resolve the actual background against a different inherited accent.
    let light = UIColor(red: 190 / 255, green: 219 / 255, blue: 1, alpha: 1)
    let blue = UIColor(red: 20 / 255, green: 71 / 255, blue: 230 / 255, alpha: 1)
    let dark = UIColor(red: 22 / 255, green: 36 / 255, blue: 86 / 255, alpha: 1)
    for style: UIUserInterfaceStyle in [.light, .dark] {
      window.overrideUserInterfaceStyle = style
      window.updateTraitsIfNeeded()
      let fill = style == .light ? light : dark
      let ink = style == .light ? blue : light
      var pair = button.glassConfiguration(prominent: false, tint: fill, foreground: ink, selectedTitle: true)
      pair.title = "Clear"
      button.setGlassConfiguration(pair, contrastOnPress: true)
      button.updateConfiguration()
      button.layoutIfNeeded()
      let background = button.configuration!.background.resolvedBackgroundColor(for: button.tintColor)
      precondition(background == fill, "Selected glass must keep the fill paired with its title")
      let backing = luminance(background, in: button.traitCollection) + 0.05
      let title = luminance(button.titleLabel!.textColor, in: button.traitCollection) + 0.05
      precondition(max(backing, title) / min(backing, title) >= 4.5, "Selected glass title lost contrast")
    }
  }

  @MainActor
  static func main() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 260, height: 100))
    checkSelectedGlassPalette(in: window)
    let solid = UIButton(type: .system)
    window.addSubview(solid)
    solid.frame = window.bounds
    for style: UIUserInterfaceStyle in [.dark, .light] {
      window.overrideUserInterfaceStyle = style
      window.updateTraitsIfNeeded()
      for tint in [UIColor(red: 0.72, green: 0.89, blue: 0.96, alpha: 1), .blue, .red] {
        for explicitVariant in [true, false] {
          var face = solid.glassConfiguration(prominent: false, filled: !explicitVariant,
            variant: explicitVariant ? "filled" : nil, tint: tint, foreground: nil)
          face.title = "Reserve"
          solid.configuration = face
          solid.updateConfiguration()
          solid.layoutIfNeeded()
          let fill = luminance(tint, in: solid.traitCollection) + 0.05
          let ink = luminance(solid.titleLabel!.textColor, in: solid.traitCollection) + 0.05
          precondition(max(fill, ink) / min(fill, ink) >= 4.5, "Unreadable title on a tinted filled button")
        }
      }
    }
    solid.removeFromSuperview()
    let actual = GlassControlButton(type: .system)
    let reference = UIButton(type: .system)
    let selected = GlassControlButton(type: .system)
    window.addSubview(selected)
    selected.frame = window.bounds
    selected.isSelected = true
    window.overrideUserInterfaceStyle = .light
    var paired = selected.glassConfiguration(prominent: false, tint: .white, foreground: .black, selectedTitle: true)
    paired.title = "Save"
    selected.setGlassConfiguration(paired)
    selected.updateConfiguration()
    selected.layoutIfNeeded()
    precondition(!paired.automaticallyUpdateForSelection && selected.isSelected)
    precondition(selected.titleLabel?.text == "Save")
    let titleInk = luminance(selected.titleLabel!.textColor, in: selected.traitCollection)
    precondition(1.05 / (titleInk + 0.05) >= 4.5)
    selected.removeFromSuperview()
    for variant in ["filled", "tinted", "bordered", "plain", "destructive"] {
      let config = actual.glassConfiguration(prominent: false, variant: variant,
        tint: variant == "bordered" ? .systemBlue : nil, foreground: nil)
      switch variant {
      case "destructive": precondition(config.baseBackgroundColor == .systemRed)
      case "bordered": precondition(config.background.strokeWidth == 1 && config.background.strokeColor == .systemBlue)
      case "plain": precondition(config.background == UIButton.Configuration.plain().background)
      case "tinted": precondition(config.background == UIButton.Configuration.tinted().background)
      default: precondition(config.background == UIButton.Configuration.filled().background)
      }
      actual.frame = CGRect(x: 0, y: 0, width: 160, height: 48)
      var layout = config
      layout.title = "Save"
      layout.image = UIImage(systemName: "checkmark")
      actual.setGlassConfiguration(layout)
      actual.layoutIfNeeded()
      precondition(actual.bounds.contains(actual.titleLabel!.frame))
      precondition(actual.bounds.contains(actual.imageView!.frame))
    }
    let outlined = GlassControlButton(type: .system)
    window.addSubview(outlined)
    func configureOutline() {
      outlined.setGlassConfiguration(outlined.glassConfiguration(prominent: false,
        variant: "bordered", tint: nil, foreground: nil))
    }
    func checkOutline() {
      let background = outlined.configuration!.background
      precondition(background.strokeWidth == 1)
      precondition(background.resolvedStrokeColor(for: outlined.tintColor) == outlined.tintColor)
    }
    configureOutline()
    for style: UIUserInterfaceStyle in [.light, .dark] {
      window.overrideUserInterfaceStyle = style
      window.updateTraitsIfNeeded()
      window.tintColor = .magenta
      checkOutline()
      window.tintColor = .systemGreen
      checkOutline()
      outlined.tintAdjustmentMode = .dimmed
      checkOutline()
      configureOutline()
      outlined.tintAdjustmentMode = .automatic
      checkOutline()
    }
    outlined.removeFromSuperview()
    window.tintColor = nil
    let tints: [UIColor?] = [.white, .black, .systemBlue, .red, .magenta, .gray,
                             .white.withAlphaComponent(0.5), nil]
    for button in [actual, reference] {
      window.addSubview(button)
      button.frame = window.bounds
      button.menu = UIMenu(children: [UIAction(title: "Favourites") { _ in }])
    }
    var comparisons = 0
    for appearance: UIUserInterfaceStyle in [.light, .dark] {
      window.overrideUserInterfaceStyle = appearance
      let plate: UIColor = appearance == .dark ? .black : .white
      for category: UIContentSizeCategory in [.large, .accessibilityExtraExtraExtraLarge] {
        window.traitOverrides.preferredContentSizeCategory = category
        window.updateTraitsIfNeeded()
        for tint in tints {
          for variant in ["prominent", "regular", "filled", "chip"] {
            let prominently = variant == "prominent"
            let ink: UIColor? = variant == "regular" ? .label : nil
            var system: UIButton.Configuration
            switch variant {
            case "chip": system = .tinted(); system.buttonSize = .small
            case "filled": system = .filled()
            case "prominent": system = liquidGlassActive ? .prominentGlass() : .filled()
            default: system = liquidGlassActive ? .glass() : tint == nil ? .gray() : .tinted()
            }
            if let tint { system.baseBackgroundColor = tint }
            if let ink { system.baseForegroundColor = ink }
            if let tint, variant == "filled" || (prominently && !liquidGlassActive) {
              // Compare to the same UIKit face with the higher-contrast ink.
              let backdrop = luminance(plate, in: actual.traitCollection)
              let background = tint.cgColor.alpha < 1
                ? UIColor(white: backdrop + (1 - backdrop) * tint.cgColor.alpha, alpha: 1)
                : tint
              let level = luminance(background, in: actual.traitCollection) + 0.05
              system.baseForegroundColor = level / 0.05 >= 1.05 / level ? .black : .white
            }
            var config = actual.glassConfiguration(prominent: prominently, filled: variant == "filled",
              filterChip: variant == "chip", tint: tint, foreground: ink)
            precondition(config.baseBackgroundColor == system.baseBackgroundColor)
            precondition(config.baseForegroundColor == system.baseForegroundColor)
            precondition(config.contentInsets == system.contentInsets && config.cornerStyle == system.cornerStyle)
            precondition(config.buttonSize == system.buttonSize && config.automaticallyUpdateForSelection == system.automaticallyUpdateForSelection)
            precondition(config.background.backgroundColor == system.background.backgroundColor)
            for title in [nil, "Save"] as [String?] {
              config.title = title
              system.title = title
              let image = UIImage(systemName: title == nil ? "sparkle" : "bookmark")
              config.image = image
              system.image = image
              actual.setGlassConfiguration(config)
              reference.configuration = system
              for selected in [false, true] {
                for (enabled, pressed) in [(true, false), (true, true), (false, false)] {
                  for control in [actual, reference] {
                    control.isSelected = selected
                    control.isEnabled = enabled
                    control.isHighlighted = pressed
                    control.updateConfiguration()
                    control.layoutIfNeeded()
                  }
                  precondition(actual.traitCollection.accessibilityContrast == reference.traitCollection.accessibilityContrast)
                  precondition(actual.configuration?.image?.renderingMode != .alwaysOriginal)
                  precondition(actual.imageView?.image?.isSymbolImage == true && actual.menu != nil)
                  let a = actual.imageView?.tintColor?.resolvedColor(with: actual.traitCollection)
                  let b = reference.imageView?.tintColor?.resolvedColor(with: reference.traitCollection)
                  precondition(a?.cgColor == b?.cgColor, "UIKit tint mismatch: \(String(describing: a)) and \(String(describing: b))")
                  if let title {
                    precondition(actual.titleLabel?.text == title)
                    let actualInk = actual.titleLabel!.textColor!.resolvedColor(with: actual.traitCollection)
                    let referenceInk = reference.titleLabel!.textColor!.resolvedColor(with: reference.traitCollection)
                    precondition(actualInk.cgColor.alpha == referenceInk.cgColor.alpha)
                    precondition(abs(luminance(actualInk, in: actual.traitCollection) - luminance(referenceInk, in: reference.traitCollection)) < 0.001)
                  }
                  if category == .large && tint == .magenta {
                    precondition(symbolPixels(in: actual, plate: plate, region: actual.bounds) ==
                                 symbolPixels(in: reference, plate: plate, region: reference.bounds),
                                 "A native button's visible title, symbol and material must match the UIKit configuration")
                  }
                  comparisons += 1
                }
              }
            }
          }
        }
      }
    }
    precondition(comparisons == 1536)
    print("Compared all 1536 button states against stock UIKit, including highlighted, disabled and selected symbols.")
  }
}

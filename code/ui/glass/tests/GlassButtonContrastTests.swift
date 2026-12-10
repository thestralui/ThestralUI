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
  static func verifyTitledSymbolInk() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 240, height: 100))
    let button = GlassControlButton(type: .system)
    window.addSubview(button)
    button.frame = CGRect(x: 10, y: 10, width: 220, height: 80)
    let purple = UIColor(red: 164/255, green: 55/255, blue: 237/255, alpha: 1)
    for appearance: UIUserInterfaceStyle in [.light, .dark] {
      window.overrideUserInterfaceStyle = appearance
      let title: UIColor = appearance == .dark ? .white : .black
      let backing: UIColor = appearance == .dark ? .black : .white
      var config = button.glassConfiguration(prominent: false, tint: backing, foreground: title)
      config.title = "Ask"
      config.image = UIImage(systemName: "sparkle")
      config.imagePadding = 6
      config.preferredSymbolConfigurationForImage = .init(pointSize: 22)
      button.setGlassConfiguration(config, highlightedTint: nil, symbolInk: purple)
      for held in [false, true] {
        button.isHighlighted = held
        button.updateConfiguration()
        window.layoutIfNeeded()
        button.layoutIfNeeded()
        let image = button.imageView!
        let region = image.convert(image.bounds, to: button)
        let pixels = symbolPixels(in: button, plate: backing, region: region)
        let solid = pixels.filter { abs(Int($0[0])-164) <= 2 && abs(Int($0[1])-55) <= 2 && abs(Int($0[2])-237) <= 2 }
        precondition(solid.count > 20, "Titled button lost its separate SF Symbol ink")
        let titleInk = luminance(button.titleLabel!.textColor, in: button.traitCollection)
        precondition(abs(titleInk - luminance(title, in: button.traitCollection)) < 0.001)
        print("Titled system sparkle", appearance == .dark ? "dark" : "light", held ? "held" : "rest", solid.count, "purple pixels, title luminance", titleInk)
      }
      button.isHighlighted = false
      button.isEnabled = false
      precondition(button.configuration?.image?.renderingMode != .alwaysOriginal)
      button.isEnabled = true
    }
  }

  @MainActor
  static func verifyRenderedSymbolInk() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 90, height: 90))
    let purple = UIColor(red: 158/255, green: 16/255, blue: 180/255, alpha: 1)
    for scheme: UIUserInterfaceStyle in [.dark, .light] {
      window.overrideUserInterfaceStyle = scheme
      for (symbol, ink, rgb) in [("sparkle", purple, [158,16,180]), ("flame", UIColor.white, [255,255,255])] {
        let pale = UIColor(red: 206/255, green: 204/255, blue: 206/255, alpha: 1)
        let plate = symbol == "sparkle" ? pale : UIColor(white: 0.13, alpha: 1)
        let button = GlassControlButton(type: .system)
        window.addSubview(button)
        button.frame = CGRect(x: 15, y: 15, width: 55, height: 55)
        button.overrideUserInterfaceStyle = symbol == "sparkle" ? .light : scheme
        var config = button.glassConfiguration(prominent: false, tint: plate, foreground: ink, materialBackground: plate)
        config.image = UIImage(systemName: symbol)
        config.preferredSymbolConfigurationForImage = UIImage.SymbolConfiguration(pointSize: 20, weight: .regular)
        let pressTint = symbol == "sparkle" ? UIColor(white: 0.90, alpha: 1) : nil
        button.setGlassConfiguration(config, highlightedTint: pressTint, symbolInk: ink)
        func pixels() -> [[UInt8]] {
          button.updateConfiguration()
          window.layoutIfNeeded()
          button.layoutIfNeeded()
          return symbolPixels(in: button, plate: plate)
        }
        for highlighted in [false, true] {
          button.isHighlighted = highlighted
          let count = pixels().filter { p in zip(p, rgb).allSatisfy { abs(Int($0.0) - $0.1) <= 2 } }.count
          precondition(count > 20, "Authored symbol ink is absent from the rendered button")
          print("Rendered", symbol, scheme == .dark ? "dark" : "light", highlighted ? "held" : "rest", count, "pixels at", rgb)
        }
        button.isHighlighted = false
        button.isEnabled = false
        let disabled = pixels()
        button.setGlassConfiguration(config, highlightedTint: pressTint)
        precondition(disabled == pixels(), "Disabled symbols must match the stock template rendering pixel for pixel")
        button.setGlassConfiguration(config, highlightedTint: pressTint, symbolInk: ink)
        button.isEnabled = true
        precondition(button.configuration?.image?.isSymbolImage == true)
        precondition(button.configuration?.image?.renderingMode == .alwaysOriginal)
        print("Disabled", symbol, scheme == .dark ? "dark" : "light", "matches native template in", disabled.count, "sampled pixels")
        button.removeFromSuperview()
      }
    }
  }

  @MainActor
  static func main() {
    verifyRenderedSymbolInk()
    verifyTitledSymbolInk()
    let button = UIButton(type: .system)
    let window = UIWindow()
    window.addSubview(button)
    button.bounds.size = CGSize(width: 160, height: 64)
    let tints: [UIColor?] = [.white, .black, .systemBlue, .red, .magenta, .gray,
                             .white.withAlphaComponent(0.5), nil]
    for scheme: UIUserInterfaceStyle in [.light, .dark] {
      button.overrideUserInterfaceStyle = scheme
      for category: UIContentSizeCategory in [.large, .accessibilityExtraExtraExtraLarge] {
        button.traitOverrides.preferredContentSizeCategory = category
        for tint in tints {
          var config = button.glassConfiguration(prominent: true, tint: tint, foreground: .lightGray)
          config.title = "Open"
          button.configuration = config
          button.updateConfiguration()
          window.layoutIfNeeded()
          button.layoutIfNeeded()

          precondition(config.baseForegroundColor == nil)
          precondition(button.traitCollection.accessibilityContrast == .high)
          var pressed = AttributeContainer()
          pressed.uiKit.foregroundColor = UIColor.black.withAlphaComponent(0.55)
          precondition(config.titleTextAttributesTransformer?(pressed).uiKit.foregroundColor == UIColor.black)
          let label = button.titleLabel!
          let ink = luminance(label.textColor, in: label.traitCollection)
          let fill = luminance(config.baseBackgroundColor!, in: button.traitCollection)
          let ratio = (max(ink, fill) + 0.05) / (min(ink, fill) + 0.05)
          precondition(ratio >= 4.5, "Open contrast: \(ratio), tint: \(String(describing: tint))")
        }
      }
    }
    for style: UIUserInterfaceStyle in [.light, .dark] {
      button.overrideUserInterfaceStyle = style
      button.isEnabled = false
      let ink: UIColor = style == .dark ? .white : .black
      let fill = ink.withAlphaComponent(0.1)
      var status = button.glassConfiguration(prominent: false, filled: true, tint: fill, foreground: ink, preserveDisabledTitleColor: true)
      status.title = "Slots unavailable"
      button.configuration = status
      button.updateConfiguration()
      button.layoutIfNeeded()
      precondition(!button.isEnabled)
      let rendered = button.titleLabel!.textColor!.resolvedColor(with: button.traitCollection)
      precondition(abs(luminance(rendered, in: button.traitCollection) - luminance(ink, in: button.traitCollection)) < 0.01 && rendered.cgColor.alpha >= 0.99, "The disabled status must retain its requested ink")
    }
    button.isEnabled = true
    let solid = button.glassConfiguration(prominent: true, filled: true, tint: .white, foreground: .black)
    precondition(solid.baseForegroundColor == .black && solid.baseBackgroundColor == .white)
    precondition(!button.traitOverrides.contains(UITraitAccessibilityContrast.self))
    let regular = button.glassConfiguration(prominent: false, tint: .systemBlue, foreground: .systemRed)
    precondition(regular.baseForegroundColor == .systemRed)
    precondition(regular.baseBackgroundColor == .systemBlue)
    precondition(!button.traitOverrides.contains(UITraitAccessibilityContrast.self))

    let mediaTint = UIColor(white: 0.1, alpha: 0.62)
    var bookmark = button.glassConfiguration(prominent: false, tint: mediaTint, foreground: .white)
    bookmark.image = UIImage(systemName: "bookmark.fill")
    button.configuration = bookmark
    button.isSelected = true
    button.updateConfiguration()
    precondition(!bookmark.automaticallyUpdateForSelection)
    precondition(button.isSelected && button.configuration?.baseBackgroundColor == mediaTint)
    precondition(button.configuration?.imageColorTransformer?(.black) == .white)
    button.isSelected = false

    for appearance: UIUserInterfaceStyle in [.dark, .light] {
      window.overrideUserInterfaceStyle = appearance
      button.overrideUserInterfaceStyle = appearance
      window.tintColor = appearance == .dark ? .white : .black
      button.updateTraitsIfNeeded()
      let system = UIButton.Configuration.glass().background.backgroundColorTransformer
      let inherited: UIColor = window.tintColor
      let nativePlate = system?(inherited) ?? inherited
      for selected in [false, true] {
        button.isSelected = selected
        var media = button.glassConfiguration(prominent: false, tint: mediaTint, foreground: .white)
        media.image = UIImage(systemName: selected ? "bookmark.fill" : "bookmark")
        button.configuration = media
        for highlighted in [false, true] {
          button.isHighlighted = highlighted
          button.updateConfiguration()
          let plate = media.background.backgroundColorTransformer?(inherited) ?? inherited
          if selected && appearance == .dark {
            precondition(plate == mediaTint.withAlphaComponent(1), "The saved symbol needs a contrasting selected plate")
          } else {
            precondition(plate == nativePlate, "Preserve a readable system plate")
          }
          precondition(button.isSelected == selected && media.imageColorTransformer?(.red) == .white)
        }
        button.isEnabled = false
        let disabledPlate = media.background.backgroundColorTransformer?(inherited) ?? inherited
        precondition(disabledPlate == nativePlate)
        button.isEnabled = true
      }
      button.isSelected = false
      button.isHighlighted = false
    }

    // A neutral toolbar save can inherit a saturated brand accent for its
    // selected plate. Keep the app's symbol legible through the native lift.
    for scheme: UIUserInterfaceStyle in [.light, .dark] {
      window.overrideUserInterfaceStyle = scheme
      button.overrideUserInterfaceStyle = scheme
      window.tintColor = scheme == .light
        ? UIColor(red: 91/255, green: 63/255, blue: 1, alpha: 1)
        : UIColor(red: 107/255, green: 81/255, blue: 1, alpha: 1)
      button.updateTraitsIfNeeded()
      let ink = UIColor(white: scheme == .light ? 0.075 : 0.965, alpha: 1)
      let accent: UIColor = window.tintColor
      let native = UIButton.Configuration.glass()
      let nativePlate = native.background.backgroundColorTransformer?(accent) ?? accent
      for selected in [false, true] {
        button.isSelected = selected
        var save = button.glassConfiguration(prominent: false, tint: nil, foreground: ink)
        save.image = UIImage(systemName: selected ? "bookmark.fill" : "bookmark")
        button.configuration = save
        for highlighted in [false, true] {
          button.isHighlighted = highlighted
          button.updateConfiguration()
          let plate = save.background.backgroundColorTransformer?(accent) ?? accent
          let expected = selected && scheme == .light ? UIColor.systemBackground.resolvedColor(with: button.traitCollection) : nativePlate
          precondition(plate.isEqual(expected))
          precondition(save.automaticallyUpdateForSelection == native.automaticallyUpdateForSelection)
          precondition(save.imageColorTransformer?(.red) == ink && button.isSelected == selected)
        }
      }
      button.isSelected = false
      button.isHighlighted = false
    }

    button.menu = UIMenu(children: [UIAction(title: "Favourites") { _ in }])
    button.showsMenuAsPrimaryAction = false
    for scheme: UIUserInterfaceStyle in [.light, .dark] {
      button.overrideUserInterfaceStyle = scheme
      button.updateTraitsIfNeeded()
      let foreground: UIColor = scheme == .light ? .black : .white
      var save = button.glassConfiguration(prominent: false, tint: nil, foreground: foreground)
      func backing(_ config: UIButton.Configuration) -> UIColor? {
        config.background.backgroundColor?.resolvedColor(with: button.traitCollection)
      }
      let systemBacking = backing(.glass())
      if scheme == .dark {
        precondition(backing(save) == UIColor.black.withAlphaComponent(0.55))
        let tinted = button.glassConfiguration(prominent: false, tint: .systemBlue, foreground: foreground)
        var systemTinted = UIButton.Configuration.glass()
        systemTinted.baseBackgroundColor = .systemBlue
        precondition(backing(tinted) == backing(systemTinted))
      } else {
        precondition(backing(save) == systemBacking)
      }
      save.title = "Save"
      save.image = UIImage(systemName: "bookmark")
      button.configuration = save
      for selected in [false, true] {
        button.isSelected = selected
        for highlighted in [false, true] {
          button.isHighlighted = highlighted
          button.updateConfiguration()
          button.layoutIfNeeded()
          let ink = button.titleLabel!.textColor!.resolvedColor(with: button.traitCollection)
          precondition(ink.cgColor.alpha == 1, "Regular menu title dimmed during highlight")
          precondition(abs(luminance(ink, in: button.traitCollection) - luminance(foreground, in: button.traitCollection)) < 0.001)
          precondition(button.imageView?.image != nil && button.menu != nil)
          precondition(button.configuration?.imageColorTransformer?(foreground.withAlphaComponent(0.75)) == foreground)
        }
      }
      button.isHighlighted = false
      button.isSelected = false
      button.isEnabled = false
      button.updateConfiguration()
      button.layoutIfNeeded()
      let inactive = button.titleLabel!.textColor!.resolvedColor(with: button.traitCollection)
      precondition(inactive.cgColor.alpha < 1 || inactive != foreground, "Disabled colors must still follow UIKit")
      let disabledSymbol = foreground.withAlphaComponent(0.3)
      precondition(button.configuration?.imageColorTransformer?(disabledSymbol) == disabledSymbol)
      button.isEnabled = true
    }
    print("System prominent foreground passed 32 appearance, Dynamic Type and tint combinations at 4.5:1 or greater.")
    print("Switching back to regular glass restored the foreground, tint and inherited contrast.")
    print("The regular Save menu retained its authored title and symbol across light/dark, selected and highlighted states; UIKit styled disabled content.")
  }
}

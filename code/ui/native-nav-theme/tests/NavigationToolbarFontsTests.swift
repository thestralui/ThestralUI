import UIKit

@main struct NavigationToolbarFontsTests {
  @MainActor static func main() {
    if #available(iOS 26.0, *) {
      for size: CGFloat in [11, 14, 27] {
        let font = UIFont.systemFont(ofSize: size, weight: .semibold)
        let plain = NSAttributedString(navigationTitleLine("Harbour", font: font, ink: .label, disclosure: false))
        precondition(plain.string == "Harbour")
        let line = NSAttributedString(navigationTitleLine("Harbour", font: font, ink: .label, disclosure: true))
        let attachment = line.attribute(.attachment, at: line.length - 1, effectiveRange: nil) as! NSTextAttachment
        precondition(attachment.image?.isSymbolImage == true)
        precondition(line.attribute(.font, at: line.length - 1, effectiveRange: nil) as? UIFont == font)
        precondition(abs(attachment.bounds.midY - font.capHeight / 2) < 0.01)
        precondition(attachment.bounds.width < font.pointSize)
      }
      let enlargedTitle = NavigationPlainTitleButton(frame: .zero)
      let largest = UITraitCollection(preferredContentSizeCategory: .accessibilityExtraExtraExtraLarge)
      let largeHeading = UIFontMetrics(forTextStyle: .headline).scaledFont(for: .systemFont(ofSize: 16, weight: .semibold), compatibleWith: largest)
      let largeCaption = UIFontMetrics(forTextStyle: .subheadline).scaledFont(for: .systemFont(ofSize: 14), compatibleWith: largest)
      let inlineHeading = NavigationInlineFont(base: .systemFont(ofSize: 16, weight: .semibold), style: .headline)
      let inlineCaption = NavigationInlineFont(base: .systemFont(ofSize: 14), style: .subheadline)
      let inline = NavigationInlineTitleView()
      for (text, detail, narrow, rtl) in [
        ("Component gallery", nil as String?, 314.0, false),
        ("Saffron Orbit", nil, 186.0, false),
        ("Amber Window", "₹480 for two guests", 314.0, false),
        ("معرض المكوّنات", "٤٨٠ روبية لضيفين", 186.0, true),
        ("Next", nil, 186.0, false)
      ] {
        inline.semanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
        inline.configure(title: text, subtitle: detail, heading: inlineHeading, caption: inlineCaption,
                         traits: largest, ink: .label, leading: true)
        var previous: CGFloat?
        for width in [narrow, 650, narrow] {
          inline.frame = CGRect(x: 0, y: 0, width: width, height: detail == nil ? 58 : 88)
          inline.setNeedsLayout()
          inline.layoutIfNeeded()
          for label in [inline.headingLabel, inline.captionLabel] where !label.isHidden {
            let content = ((label.text ?? "") as NSString).size(withAttributes: [.font: label.font!])
            precondition(ceil(content.width) <= label.bounds.width, "Clipped \(label.text ?? "") at \(width) pt")
            precondition(label.isAccessibilityElement && inline.bounds.contains(label.frame))
            precondition(label.adjustsFontForContentSizeCategory)
            precondition(label.textAlignment == (rtl ? .right : .left))
          }
          precondition(inline.headingLabel.text == text && inline.captionLabel.text == detail)
          let spoken = (inline.accessibilityElements as? [UILabel])?.compactMap { $0.text }
          precondition(spoken == [text, detail].compactMap { $0 })
          precondition(inline.headingLabel.accessibilityTraits.contains(.header))
          if width == narrow {
            if let previous { precondition(previous == inline.headingLabel.font.pointSize) }
            previous = inline.headingLabel.font.pointSize
            precondition(inline.headingLabel.font.pointSize > 16, "\(text) has \(inline.headingLabel.font.pointSize) pt at maximum text")
          } else {
            precondition(inline.headingLabel.font.pointSize >= previous!, "\(text) grew from \(narrow) to \(width) pt, heading \(previous!) to \(inline.headingLabel.font.pointSize)")
            if detail == nil { precondition(inline.headingLabel.font.pointSize == largeHeading.pointSize) }
          }
          print("Inline title \(text), width \(width), title \(inline.headingLabel.font.pointSize), caption \(detail == nil ? 0 : inline.captionLabel.font.pointSize)")
        }
      }
      let titleWindow = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
      let controller = UIViewController()
      titleWindow.rootViewController = controller
      titleWindow.isHidden = false
      titleWindow.traitOverrides.preferredContentSizeCategory = .large
      controller.view.addSubview(inline)
      inline.traitOverrides.preferredContentSizeCategory = .large
      func updateTitle() {
        inline.configure(title: "Next", subtitle: nil, heading: inlineHeading, caption: inlineCaption,
                         traits: titleWindow.traitCollection, ink: .label, leading: false)
      }
      let stop = observeNavigationTitleSize(in: titleWindow, update: updateTitle)
      updateTitle()
      inline.layoutIfNeeded()
      precondition(inline.headingLabel.font.pointSize == 16 && inline.headingLabel.textAlignment == .center)
      titleWindow.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
      titleWindow.updateTraitsIfNeeded()
      titleWindow.layoutIfNeeded()
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.03))
      inline.layoutIfNeeded()
      precondition(inline.traitCollection.preferredContentSizeCategory == .large)
      precondition(inline.headingLabel.font.pointSize == largeHeading.pointSize,
                   "Window \(titleWindow.traitCollection.preferredContentSizeCategory.rawValue), font \(inline.headingLabel.font.pointSize), expected \(largeHeading.pointSize)")
      titleWindow.traitOverrides.preferredContentSizeCategory = .large
      titleWindow.updateTraitsIfNeeded()
      titleWindow.layoutIfNeeded()
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.03))
      inline.layoutIfNeeded()
      precondition(inline.headingLabel.font.pointSize == 16)
      stop?()
      print("A clamped title followed its window from standard to maximum and back. Native labels retain Dynamic Type and spoken order.")
      let page = UIViewController()
      page.title = "Amber Window"
      let stack = UINavigationController(rootViewController: UIViewController())
      titleWindow.rootViewController = stack
      stack.pushViewController(page, animated: false)
      titleWindow.traitOverrides.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
      titleWindow.updateTraitsIfNeeded()
      inline.configure(title: page.title!, subtitle: "₹480 for two guests", heading: inlineHeading, caption: inlineCaption,
                       traits: titleWindow.traitCollection, ink: .label, leading: true)
      inline.sizeToFit()
      page.navigationItem.style = .browser
      page.navigationItem.titleView = inline
      for width: CGFloat in [402, 834, 402] {
        titleWindow.frame.size.width = width
        titleWindow.setNeedsLayout()
        titleWindow.layoutIfNeeded()
        stack.navigationBar.setNeedsLayout()
        stack.navigationBar.layoutIfNeeded()
        RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.03))
        inline.layoutIfNeeded()
        for label in [inline.headingLabel, inline.captionLabel] {
          let rectangle = label.convert(label.bounds, to: stack.navigationBar)
          precondition(stack.navigationBar.bounds.contains(rectangle), "A title escaped the inline bar: \(rectangle)")
          precondition(ceil(((label.text ?? "") as NSString).size(withAttributes: [.font: label.font!]).width) <= rectangle.width)
        }
        print("Real navigation bar \(width) pt: heading and subtitle fit inside its \(stack.navigationBar.bounds.height) pt height.")
      }
      enlargedTitle.setLines(title: navigationTitleLine("Lantern Quarter", font: largeHeading, ink: .label, disclosure: true),
                             subtitle: navigationTitleLine("Bellhaven", font: largeCaption, ink: .secondaryLabel, disclosure: false), leading: true)
      precondition(enlargedTitle.intrinsicContentSize.height <= 44, "An inline navigation title must fit between the status bar and page")
      enlargedTitle.frame = CGRect(x: 0, y: 0, width: 163, height: 44)
      enlargedTitle.layoutIfNeeded()
      precondition(enlargedTitle.bounds.contains(enlargedTitle.heading.frame) && enlargedTitle.bounds.contains(enlargedTitle.caption.frame))
      precondition(enlargedTitle.heading.intrinsicContentSize.width <= enlargedTitle.bounds.width)
      precondition(enlargedTitle.caption.text == "Bellhaven")
      let locationMenu = NavigationPlainTitleButton(frame: .zero)
      locationMenu.menu = UIMenu(children: [UIAction(title: "Choose location") { _ in }])
      locationMenu.showsMenuAsPrimaryAction = true
      let localityFont = UIFontMetrics(forTextStyle: .caption2).scaledFont(for: .systemFont(ofSize: 11, weight: .semibold), compatibleWith: largest)
      for (title, city, rtl) in [("Lantern Quarter", "Bellhaven", false), ("حي الفوانيس", "بيلهافن", true)] {
        locationMenu.semanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
        locationMenu.accessibilityLabel = title + " · " + city
        locationMenu.setLines(title: navigationTitleLine(title, font: localityFont, ink: .label, disclosure: true),
                              subtitle: navigationTitleLine(city, font: largeCaption, ink: .secondaryLabel, disclosure: false),
                              leading: true, minimumHeading: 11, minimumCaption: 12)
        for width in [165.0, 106.6667, 165.0] {
          locationMenu.frame = CGRect(x: 0, y: 0, width: width, height: 44)
          locationMenu.setNeedsLayout()
          locationMenu.layoutIfNeeded()
          let line = locationMenu.heading.attributedText!
          let font = line.attribute(.font, at: 0, effectiveRange: nil) as! UIFont
          let glyph = line.attribute(.attachment, at: line.length - 1, effectiveRange: nil) as! NSTextAttachment
          precondition(font.pointSize >= 11 && glyph.image?.isSymbolImage == true)
          precondition(locationMenu.heading.intrinsicContentSize.width <= locationMenu.heading.bounds.width)
          precondition(locationMenu.heading.textAlignment == (rtl ? .right : .left))
          precondition(locationMenu.accessibilityLabel == title + " · " + city && locationMenu.menu?.children.count == 1 && locationMenu.showsMenuAsPrimaryAction)
          print("Location menu \(title), allocated \(locationMenu.heading.bounds.width), rendered \(locationMenu.heading.intrinsicContentSize.width), heading \(font.pointSize), disclosure \(glyph.bounds.size)")
        }
      }
      let category = NavigationPlainTitleButton(frame: .zero)
      let categoryHeading = navigationTitleLine("Salons", font: .systemFont(ofSize: 12, weight: .semibold), ink: .label, disclosure: false)
      let location = navigationTitleLine("Lantern Quarter", font: .systemFont(ofSize: 12), ink: .label, disclosure: true)
      category.setLines(title: categoryHeading, subtitle: location, leading: true)
      for width: CGFloat in [103, 103.5, 200] {
        category.frame = CGRect(x: 0, y: 0, width: width, height: 44)
        category.layoutIfNeeded()
        precondition(category.caption.numberOfLines == 1 && category.heading.numberOfLines == 1)
        precondition(category.caption.frame.minY > category.heading.frame.maxY)
        precondition(category.caption.frame.minX == category.heading.frame.minX && category.heading.frame.minX > 0)
        precondition(category.caption.intrinsicContentSize.width <= category.caption.bounds.width)
        precondition(category.bounds.contains(category.heading.frame) && category.bounds.contains(category.caption.frame))
      }
      print("Single-line category and location fit the 103 pt compact navigation allocation.")
      let dining = UINavigationItem(title: "Dining")
      let styling = NavigationTitleViewBinding()
      styling.attach(category, to: dining)
      dining.titleView = nil
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.03))
      precondition(dining.titleView === category && category.caption.attributedText?.length ?? 0 > 0)
      let next = UINavigationItem(title: "Movies")
      dining.titleView = nil
      styling.attach(category, to: next)
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.03))
      precondition(dining.titleView == nil && next.titleView === category)
      let newOwner = UIView()
      next.titleView = newOwner
      styling.detach()
      precondition(next.titleView === newOwner)
      print("A restored header retains its location menu and releases it when ownership changes.")
      let button = UIButton(type: .system)
      let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
      window.overrideUserInterfaceStyle = .light
      window.addSubview(button)
      var config = button.navigationGlass(dark: true, foreground: .white)
      config.title = "405"
      button.configuration = config
      let faded = UIColor.white.withAlphaComponent(0.25)
      var attributes = AttributeContainer()
      attributes.uiKit.foregroundColor = faded
      for held in [false, true] {
        button.isHighlighted = held
        button.updateTraitsIfNeeded()
        button.updateConfiguration()
        precondition(button.traitCollection.userInterfaceStyle == .dark)
        precondition(config.titleTextAttributesTransformer?(attributes).uiKit.foregroundColor == UIColor.white)
        precondition(config.imageColorTransformer?(faded) == .white)
      }
      button.isEnabled = false
      precondition(config.titleTextAttributesTransformer?(attributes).uiKit.foregroundColor == faded)
      precondition(config.imageColorTransformer?(faded) == faded)
      let tint = UIColor(red: 0.15, green: 0.07, blue: 0.23, alpha: 0.90)
      let surface = NavigationTintedItem()
      var content = UIButton.Configuration.plain()
      var heading = AttributedString("405")
      heading.uiKit.foregroundColor = .white
      content.attributedTitle = heading
      content.image = UIImage(systemName: "circle")
      content.imagePadding = 5
      content.contentInsets = .init(top: 0, leading: 3, bottom: 0, trailing: 3)
      surface.configure(tint: tint, dark: true, content: content)
      precondition(surface.action.showsLargeContentViewer, "Fixed header controls must participate in the system viewer")
      let proposal = CGSize(width: CGFloat.greatestFiniteMagnitude, height: 44)
      let shortWidth = surface.sizeThatFits(proposal).width
      precondition(shortWidth == ceil(surface.action.sizeThatFits(proposal).width + 11))
      var large = content
      var largeTitle = AttributedString("4,055")
      largeTitle.uiKit.font = .systemFont(ofSize: 28)
      large.attributedTitle = largeTitle
      surface.configure(tint: tint, dark: true, content: large)
      precondition(surface.sizeThatFits(proposal).width > shortWidth)
      surface.configure(tint: tint, dark: true, content: content)
      precondition(surface.sizeThatFits(proposal).width == shortWidth)
      precondition(surface.effect is UIGlassEffect && (surface.effect as? UIGlassEffect)?.tintColor == tint)
      precondition(surface.action.superview === surface.contentView && surface.action.configuration == nil)
      for held in [false, true, false] {
        surface.action.isHighlighted = held
        precondition(surface.action.currentAttributedTitle?.attribute(.foregroundColor, at: 0, effectiveRange: nil) as? UIColor == .white)
        precondition(surface.action.currentImage != nil)
      }
      let highlightedSymbol = UIImage(systemName: "house")!.withTintColor(.white.withAlphaComponent(0.78), renderingMode: .alwaysOriginal)
      surface.configure(tint: tint, dark: false, content: content, highlightedImage: highlightedSymbol)
      surface.action.isHighlighted = true
      precondition(surface.action.currentImage === highlightedSymbol)
      surface.action.isHighlighted = false
      precondition(surface.action.currentImage === content.image)
      precondition(surface.overrideUserInterfaceStyle == .light)
      var bookmark = UIButton.Configuration.plain()
      bookmark.image = UIImage(systemName: "bookmark.fill")
      surface.configure(tint: tint, dark: true, content: bookmark, label: "حفظ في قائمة")
      precondition(surface.action.largeContentTitle == "حفظ في قائمة")
      precondition(surface.action.largeContentImage === bookmark.image && surface.action.scalesLargeContentImage)
      let viewers = surface.action.interactions.compactMap { $0 as? UILargeContentViewerInteraction }
      precondition(viewers.count == 1)
      let viewer = viewers[0]
      var selections = 0
      surface.action.addAction(UIAction { _ in selections += 1 }, for: .primaryActionTriggered)
      viewer.delegate?.largeContentViewerInteraction?(viewer, didEndOn: nil, at: .zero)
      viewer.delegate?.largeContentViewerInteraction?(viewer, didEndOn: surface.action, at: .zero)
      surface.action.isEnabled = false
      viewer.delegate?.largeContentViewerInteraction?(viewer, didEndOn: surface.action, at: .zero)
      precondition(selections == 1)
      print("The native large content viewer exposes the localized symbol and activates one enabled selection on release.")
      button.configuration = button.navigationGlass(dark: false, foreground: .black)
      button.updateTraitsIfNeeded()
      precondition(button.traitCollection.userInterfaceStyle == .light)
      print("Glass header adopts the local appearance and preserves enabled title and symbol ink during contact.")
    }
    let route = UIViewController()
    let descriptors = [[["id": "pay", "label": "Pay bill"]],
                       [["id": "more", "label": "More", "actions": [["id": "later", "label": "Later"]]]]]
    for category: UIContentSizeCategory in [.extraSmall, .large, .extraExtraExtraLarge, .accessibilityExtraExtraExtraLarge] {
      let traits = UITraitCollection(preferredContentSizeCategory: category)
      let points = UIFontMetrics(forTextStyle: .subheadline).scaledValue(for: 15, compatibleWith: traits)
      let font = UIFont.systemFont(ofSize: points, weight: .semibold)
      let items = NavigationToolbarItems.make(descriptors, font: font, tint: .systemIndigo) { _ in }
      route.setToolbarItems(items, animated: false)
      precondition(items.count == 3 && route.toolbarItems?.first === items.first)
      for item in [items[0], items[2]] {
        for state: UIControl.State in [.normal, .highlighted, .selected, .disabled] {
          precondition(item.titleTextAttributes(for: state)?[.font] as? UIFont == font)
        }
        precondition(item.tintColor == .systemIndigo)
      }
      precondition(items[0].primaryAction != nil && items[2].menu?.children.count == 1)
      print("\(category.rawValue) toolbar item \(points) pt")
    }
  }
}

import UIKit

@main
struct NavigationSearchFontTests {
  @MainActor static func main() {
    checkAccessoryHitTarget()
    checkCompactSearchGeometry()
    checkPromptFitsAvailableWidth()
    let search = UISearchController(searchResultsController: nil)
    let field = search.searchBar.searchTextField
    let binding = NavigationSearchFontBinding()
    let bar = search.searchBar
    bar.frame = CGRect(x: 0, y: 0, width: 240, height: 44)
    bar.traitOverrides.preferredContentSizeCategory = .extraExtraLarge
    bar.layoutIfNeeded()
    let magnifier = field.leftView as! UIImageView
    field.font = .systemFont(ofSize: 17)
    let originalSymbol = magnifier.preferredSymbolConfiguration
    field.traitOverrides.preferredContentSizeCategory = .large

    field.returnKeyType = .search
    binding.update(bar, font: .systemFont(ofSize: 14), category: .large, submitKey: "return")
    precondition(field.returnKeyType == .default)
    binding.detach()
    precondition(field.returnKeyType == .search)

    var taps = 0
    let margins = bar.directionalLayoutMargins
    let priorRightView = field.rightView
    let priorMode = field.rightViewMode
    binding.update(bar, font: .systemFont(ofSize: 14), category: .large,
                   accessory: ["id":"ask", "label":"Ask", "systemImage":"sparkle"]) { taps += 1 }
    if bar.traitCollection.userInterfaceIdiom == .phone {
      precondition(bar.directionalLayoutMargins.leading == margins.leading + 7)
      precondition(bar.directionalLayoutMargins.trailing == margins.trailing + 7)
    }
    let accessoryButton = field.rightView as! UIButton
    precondition(accessoryButton.accessibilityLabel == "Ask" && field.rightViewMode == .unlessEditing)
    accessoryButton.sendActions(for: .primaryActionTriggered)
    precondition(taps == 1)
    binding.detach()
    precondition(bar.directionalLayoutMargins == margins)
    precondition(field.rightView === priorRightView && field.rightViewMode == priorMode)

    for category in [UIContentSizeCategory.extraSmall, .extraExtraExtraLarge, .accessibilityExtraExtraExtraLarge] {
      let traits = UITraitCollection(preferredContentSizeCategory: category)
      let pointSize = UIFontMetrics(forTextStyle: .body).scaledValue(for: 17, compatibleWith: traits)
      let face = UIFont(name: "Georgia", size: pointSize)!
      binding.update(search.searchBar, font: face, category: category)
      precondition(field.font == face && field.traitOverrides.preferredContentSizeCategory == category)
      // A later bar appearance update can reinstall the local default.
      field.font = .systemFont(ofSize: 17)
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
      precondition(field.font == face && !field.adjustsFontForContentSizeCategory)
      let barFont = UIFont.preferredFont(forTextStyle: .body, compatibleWith: bar.traitCollection)
      let compact = UIFont.preferredFont(forTextStyle: .body,
        compatibleWith: UITraitCollection(preferredContentSizeCategory: .extraExtraLarge))
      let expected = (originalSymbol ?? .unspecified).applying(UIImage.SymbolConfiguration(pointSize: min(barFont.pointSize, compact.pointSize)))
      precondition(magnifier.preferredSymbolConfiguration == expected)
      if category.isAccessibilityCategory { precondition(magnifier.intrinsicContentSize.height < bar.bounds.height) }
      print("\(category.rawValue) restored \(pointSize) pt")
    }
    binding.detach()
    precondition(magnifier.preferredSymbolConfiguration == originalSymbol)
    precondition(field.font?.pointSize == 17 && field.traitOverrides.preferredContentSizeCategory == .large)
    field.traitOverrides.remove(UITraitPreferredContentSizeCategory.self)
    binding.update(search.searchBar, font: .systemFont(ofSize: 15), category: .extraSmall)
    binding.detach()
    precondition(!field.traitOverrides.contains(UITraitPreferredContentSizeCategory.self))
    let customImage = UIImage(systemName: "star")!
    bar.setImage(customImage, for: .search, state: .normal)
    binding.update(bar, font: .systemFont(ofSize: 48), category: .accessibilityExtraExtraExtraLarge)
    precondition(bar.image(for: .search, state: .normal) === customImage)
    binding.detach()
    precondition(bar.image(for: .search, state: .normal) === customImage)
  }

  @MainActor private static func checkPromptFitsAvailableWidth() {
    let bar = UISearchBar()
    let field = bar.searchTextField
    let binding = NavigationSearchFontBinding()
    let category = UIContentSizeCategory.accessibilityExtraExtraExtraLarge
    let font = UIFont.preferredFont(forTextStyle: .body, compatibleWith: UITraitCollection(preferredContentSizeCategory: category))
    let originalHint = "Opens results"
    field.accessibilityHint = originalHint
    for (full, compact, direction) in [
      ("Search for Saffron Orbit", "Search", UISemanticContentAttribute.forceLeftToRight),
      ("ابحث عن مطعم سافرون أوربت", "بحث", UISemanticContentAttribute.forceRightToLeft)
    ] {
      bar.semanticContentAttribute = direction
      bar.frame = CGRect(x: 0, y: 0, width: 370, height: 144)
      bar.placeholder = full
      bar.setNeedsLayout()
      bar.layoutIfNeeded()
      let prompts = ["full": full, "compact": compact]
      binding.update(bar, font: font, category: category, accessory: ["label": "Ask"], prompt: prompts)
      bar.layoutIfNeeded()
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
      precondition(field.placeholder == compact && field.accessibilityHint?.contains(full) == true)
      precondition(field.accessibilityHint?.contains(originalHint) == true && field.font == font)
      field.text = "42"
      bar.frame.size.width = 1200
      bar.setNeedsLayout()
      bar.layoutIfNeeded()
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
      precondition(field.placeholder == full && field.accessibilityHint == originalHint && field.text == "42")
      bar.frame.size.width = 370
      bar.setNeedsLayout()
      bar.layoutIfNeeded()
      RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.05))
      precondition(field.placeholder == compact && field.text == "42")
      binding.update(bar, font: .systemFont(ofSize: 14), category: .large, prompt: prompts)
      precondition(field.placeholder == full && field.accessibilityHint == originalHint)
      binding.update(bar, font: font, category: category, prompt: prompts)
      binding.update(bar, font: font, category: category, prompt: ["full": compact, "compact": compact])
      precondition(field.placeholder == compact && field.accessibilityHint == originalHint)
      binding.detach()
      field.text = nil
      print("Scoped prompt fitted and restored:", compact)
    }
  }

  @MainActor private static func checkCompactSearchGeometry() {
    guard #available(iOS 26, *) else { return }
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 402, height: 874))
    window.traitOverrides.userInterfaceIdiom = .phone
    let screen = UIViewController()
    window.rootViewController = screen
    window.makeKeyAndVisible()
    window.updateTraitsIfNeeded()
    precondition(window.traitCollection.userInterfaceIdiom == .phone)

    let search = UISearchController(searchResultsController: nil)
    let bar = search.searchBar
    let field = bar.searchTextField
    let binding = NavigationSearchFontBinding()
    screen.view.addSubview(bar)
    bar.frame = CGRect(x: 0, y: 116, width: 402, height: 68)
    bar.layoutIfNeeded()
    let unconfigured = field.convert(field.bounds, to: bar)
    let accessory = ["id":"ask", "label":"Ask", "systemImage":"sparkle"]
    binding.update(bar, font: .systemFont(ofSize: 14), category: .large, accessory: accessory)
    bar.layoutIfNeeded()
    let original = field.convert(field.bounds, to: bar)
    let naturalMask = field.translatesAutoresizingMaskIntoConstraints
    func apply(_ category: UIContentSizeCategory) {
      binding.update(bar, font: .systemFont(ofSize: 14), category: category,
                     accessory: accessory, controller: search)
      bar.layoutIfNeeded()
    }
    apply(.large)
    let compact = field.convert(field.bounds, to: bar)
    let inset = min(original.minX, bar.bounds.width - original.maxX) + PlatformLayout.searchAccessoryMargin
    precondition(abs(compact.minX - inset) < 0.5 && abs(compact.maxX - (bar.bounds.width - inset)) < 0.5)
    precondition(compact.minY == PlatformLayout.compactSearchTopInset && compact.height == PlatformLayout.minimumHitTarget)
    // UIKit restores the field during its own dismissal, after editing already ended.
    field.frame = original
    search.delegate?.didDismissSearchController?(search)
    RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.03))
    bar.layoutIfNeeded()
    precondition(field.convert(field.bounds, to: bar) == compact)
    // The physical Close transition writes the old frame again after its delegate has finished.
    field.layer.bounds.size = original.size
    RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.04))
    let settled = field.convert(field.bounds, to: bar)
    precondition(settled == compact, "A late UIKit layout replaced the resting field: \(settled)")
    print("After a late dismissal resize the resting field is", settled)
    apply(.extraExtraExtraLarge)
    precondition(field.translatesAutoresizingMaskIntoConstraints == naturalMask && field.bounds.width == original.width,
                 "Enlarged field did not resume its native layout: \(field.frame), original \(original), mask \(field.translatesAutoresizingMaskIntoConstraints) / \(naturalMask)")
    apply(.large)
    field.becomeFirstResponder()
    precondition(field.translatesAutoresizingMaskIntoConstraints == naturalMask)
    field.resignFirstResponder()
    binding.detach()
    precondition(search.delegate == nil)
    bar.layoutIfNeeded()
    precondition(field.translatesAutoresizingMaskIntoConstraints == naturalMask && field.bounds.width == unconfigured.width,
                 "Detached native field \(field.frame), original \(unconfigured), mask \(field.translatesAutoresizingMaskIntoConstraints) / \(naturalMask)")
  }

  @MainActor private static func checkAccessoryHitTarget() {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 834, height: 1194))
    let screen = UIViewController()
    window.rootViewController = screen
    window.makeKeyAndVisible()
    let search = UISearchController(searchResultsController: nil)
    let bar = search.searchBar
    let field = bar.searchTextField
    let binding = NavigationSearchFontBinding()
    screen.view.addSubview(bar)
    let originalMinimumSize = field.minimumFontSize
    func placeholderLabel(in view: UIView) -> UILabel? {
      if let label = view as? UILabel, label.text == bar.placeholder { return label }
      for child in view.subviews {
        if let label = placeholderLabel(in: child) { return label }
      }
      return nil
    }

    for width: CGFloat in [320, 402, 834] {
      for category: UIContentSizeCategory in [.large, .accessibilityExtraExtraExtraLarge] {
        for rtl in [false, true] {
          window.traitOverrides.preferredContentSizeCategory = category
          window.updateTraitsIfNeeded()
          bar.semanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
          bar.frame = CGRect(x: 0, y: 90, width: width, height: 64)
          let font = UIFont.preferredFont(forTextStyle: .body, compatibleWith: window.traitCollection)
          bar.placeholder = rtl ? "ابحث عن Saffron Orbit" : "Search for Saffron Orbit"
          let label = rtl ? "اسأل آوتينغ" : "Ask Outing"
          var taps = 0
          binding.update(bar, font: font, category: category, accessory: [
            "id": "search-ask", "label": label, "systemImage": "sparkle"
          ]) { taps += 1 }
          bar.setNeedsLayout()
          bar.layoutIfNeeded()
          let button = field.rightView as! UIButton
          let frame = button.convert(button.bounds, to: window)
          let text = field.textRect(forBounds: field.bounds)
          let placeholder = placeholderLabel(in: field)!
          if category.isAccessibilityCategory {
            let minimum = placeholder.font.pointSize * (placeholder.adjustsFontSizeToFitWidth ? placeholder.minimumScaleFactor : 1)
            precondition(minimum >= font.pointSize - 0.01,
                         "A narrow search field shrank its accessible placeholder to \(minimum) pt")
            precondition(field.placeholder == bar.placeholder && field.font == font)
          } else {
            precondition(field.minimumFontSize == originalMinimumSize)
          }
          precondition(button.accessibilityLabel == label && button.configuration?.image != nil)
          for offset: CGFloat in [-21.5, 0, 21.5] {
            let hit = window.hitTest(CGPoint(x: frame.midX, y: frame.midY + offset), with: nil)
            precondition(hit === button || hit?.isDescendant(of: button) == true,
                         "A touch at vertical offset \(offset) missed the accessory in \(frame)")
          }
          let editPoint = field.convert(CGPoint(x: text.midX, y: text.midY), to: window)
          let editHit = window.hitTest(editPoint, with: nil)
          precondition(editHit === field || editHit?.isDescendant(of: field) == true)
          precondition(editHit !== button && editHit?.isDescendant(of: button) != true)
          button.sendActions(for: .primaryActionTriggered)
          precondition(taps == 1 && field.rightViewMode == .unlessEditing)
          print(width, category.rawValue, rtl ? "RTL" : "LTR", "Ask bounds", frame,
                "upper, center and lower touches reached the action")
        }
      }
    }
    binding.update(bar, font: .systemFont(ofSize: 44), category: .accessibilityExtraExtraExtraLarge)
    precondition(field.minimumFontSize == originalMinimumSize)
    binding.update(bar, font: .systemFont(ofSize: 44), category: .accessibilityExtraExtraExtraLarge,
                   accessory: ["id": "search-ask", "label": "Ask Outing"])
    binding.detach()
    precondition(field.minimumFontSize == originalMinimumSize)
  }
}

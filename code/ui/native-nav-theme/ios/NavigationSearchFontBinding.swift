import UIKit

// A search controller inherits the navigation bar's compact text category. Carry
// the screen category into the field, including when UIKit reconfigures it later.
final class NavigationSearchFontBinding {
  private let compactLayout = NavigationCompactSearchLayout()
  private weak var field: UISearchTextField?
  private weak var bar: UISearchBar?
  private var originalMargins: NSDirectionalEdgeInsets?
  private weak var magnifier: UIImageView?
  private var originalSymbol: UIImage.SymbolConfiguration?
  private var original: UIFont?
  private var originalMinimumSize: CGFloat?
  private var originalReturnKey: UIReturnKeyType?
  private var originalAdjusts = false
  private var originalCategory: UIContentSizeCategory?
  private var fontObservation: NSKeyValueObservation?
  private var desired: UIFont?
  private var prompt: (full: String, compact: String)?
  private var boundsObservation: NSKeyValueObservation?
  private var placeholderObservation: NSKeyValueObservation?
  private var originalHint: String?
  private var fittedHint: String?

  private var accessoryButton: UIButton?
  private var savedRightView: UIView?
  private var savedRightMode: UITextField.ViewMode = .never
  private var onAccessory: (() -> Void)?

  func update(_ searchBar: UISearchBar?, font: UIFont, category: UIContentSizeCategory,
              submitKey: String? = nil, accessory: [String: String]? = nil, controller: UISearchController? = nil,
              prompt: [String: String]? = nil, onPress: (() -> Void)? = nil) {
    let next = searchBar?.searchTextField
    if field !== next {
      detach()
      bar = searchBar
      originalMargins = searchBar?.directionalLayoutMargins
      field = next
      original = next?.font
      originalAdjusts = next?.adjustsFontForContentSizeCategory ?? false
      if #available(iOS 17, *), let next, next.traitOverrides.contains(UITraitPreferredContentSizeCategory.self) {
        originalCategory = next.traitOverrides.preferredContentSizeCategory
      }
      fontObservation = next?.observe(\.font, options: [.new]) { [weak self] field, _ in
        guard let self, field.font != self.desired else { return }
        DispatchQueue.main.async { [weak self, weak field] in
          guard let self, let field, self.field === field else { return }
          self.applyFont(to: field)
        }
      }
      boundsObservation = next?.layer.observe(\.bounds, options: [.new]) { [weak self] _, _ in
        DispatchQueue.main.async { [weak self] in
          self?.fitPrompt()
          self?.compactLayout.reconcileRestingFrame()
        }
      }
      placeholderObservation = searchBar?.observe(\.placeholder, options: [.new]) { [weak self] _, _ in
        DispatchQueue.main.async { [weak self] in self?.fitPrompt() }
      }
    }
    guard let next else { return }
    if let imageView = next.leftView as? UIImageView, magnifier !== imageView {
      magnifier?.preferredSymbolConfiguration = originalSymbol
      magnifier = imageView
      originalSymbol = imageView.preferredSymbolConfiguration
    }
    if let submitKey {
      if originalReturnKey == nil { originalReturnKey = next.returnKeyType }
      let key: UIReturnKeyType = submitKey == "return" ? .default : .search
      if next.returnKeyType != key {
        next.returnKeyType = key
        if next.isFirstResponder { next.reloadInputViews() }
      }
    } else {
      restoreReturnKey()
    }
    if let label = accessory?["label"] {
      if accessoryButton == nil {
        savedRightView = next.rightView
        savedRightMode = next.rightViewMode
        let button = UIButton(type: .system)
        button.addAction(UIAction { [weak self] _ in self?.onAccessory?() }, for: .primaryActionTriggered)
        accessoryButton = button
      }
      onAccessory = onPress
      if let button = accessoryButton {
        var config = UIButton.Configuration.plain()
        config.title = label
        config.image = accessory?["systemImage"].flatMap { UIImage(systemName: $0) }
        config.preferredSymbolConfigurationForImage = UIImage.SymbolConfiguration(pointSize: PlatformLayout.searchAccessorySymbol)
        config.imagePadding = PlatformLayout.searchAccessoryGap
        let titleFont = font.withSize(min(font.pointSize, PlatformLayout.searchAccessorySymbol))
        // UISearchTextField fits its right view from the button configuration.
        // Give the compact title a full touch target when the field lays it out.
        let verticalInset = max(PlatformLayout.searchAccessoryVerticalInset,
                                ceil((PlatformLayout.minimumHitTarget - titleFont.lineHeight) / 2))
        config.contentInsets = .init(top: verticalInset, leading: PlatformLayout.searchAccessoryLeadingInset,
                                     bottom: verticalInset, trailing: PlatformLayout.searchAccessoryTrailingInset)
        config.titleTextAttributesTransformer = UIConfigurationTextAttributesTransformer { current in
          var adjusted = current
          adjusted.font = titleFont
          return adjusted
        }
        button.configuration = config
        button.accessibilityIdentifier = accessory?["id"]
        button.accessibilityLabel = label
        button.sizeToFit()
        next.rightView = button
        next.rightViewMode = .unlessEditing
      }
    } else {
      removeAccessory()
    }
    if accessoryButton != nil && category.isAccessibilityCategory {
      // The placeholder and editable text should use the same Dynamic Type size.
      if originalMinimumSize == nil { originalMinimumSize = next.minimumFontSize }
      let minimum = max(originalMinimumSize ?? .zero, font.pointSize)
      if next.minimumFontSize != minimum { next.minimumFontSize = minimum }
    } else {
      restoreMinimumSize()
    }
    if let bar, let originalMargins {
      var margins = originalMargins
      if accessory != nil && bar.traitCollection.userInterfaceIdiom == .phone {
        margins.leading += PlatformLayout.searchAccessoryMargin
        margins.trailing += PlatformLayout.searchAccessoryMargin
      }
      if bar.directionalLayoutMargins != margins { bar.directionalLayoutMargins = margins }
    }
    desired = font
    if #available(iOS 17, *), !next.traitOverrides.contains(UITraitPreferredContentSizeCategory.self) ||
        next.traitOverrides.preferredContentSizeCategory != category {
      next.traitOverrides.preferredContentSizeCategory = category
    }
    applyFont(to: next)
    if category.isAccessibilityCategory, let full = prompt?["full"], let compact = prompt?["compact"],
       !compact.isEmpty, full != compact {
      self.prompt = (full, compact)
      fitPrompt()
    } else {
      restorePrompt(replacingWith: prompt?["full"])
    }
    if #available(iOS 26, *) {
      compactLayout.update(accessory == nil ? nil : controller, category: category)
    }
  }

  // A system search editor has one line. Use its localized field name when an
  // example cannot fit, and keep the complete example available to VoiceOver.
  private func fitPrompt() {
    guard let prompt, let field, let font = desired, field.bounds.width > 0 else { return }
    // placeholderRect hugs the current string and stays short after a resize.
    let available = field.textRect(forBounds: field.bounds).width
    guard available > 0 else { return }
    func width(_ string: String) -> CGFloat {
      ceil((string as NSString).size(withAttributes: [.font: font]).width)
    }
    let fullWidth = width(prompt.full)
    let compact = fullWidth > available && width(prompt.compact) < fullWidth
    let visible = compact ? prompt.compact : prompt.full
    if field.placeholder != visible { field.placeholder = visible }
    if compact {
      if fittedHint == nil || field.accessibilityHint != fittedHint { originalHint = field.accessibilityHint }
      let hint = [prompt.full, originalHint].compactMap { $0 }.filter { !$0.isEmpty }
      let combined = originalHint == prompt.full ? prompt.full : hint.joined(separator: " ")
      if field.accessibilityHint != combined { field.accessibilityHint = combined }
      fittedHint = combined
    } else {
      restoreHint()
    }
  }

  private func restoreHint() {
    if let fittedHint, field?.accessibilityHint == fittedHint { field?.accessibilityHint = originalHint }
    fittedHint = nil
    originalHint = nil
  }

  private func restorePrompt(replacingWith replacement: String? = nil) {
    if let prompt, field?.placeholder == prompt.compact { field?.placeholder = replacement ?? prompt.full }
    self.prompt = nil
    restoreHint()
  }

  private func applyFont(to field: UISearchTextField) {
    if field.adjustsFontForContentSizeCategory { field.adjustsFontForContentSizeCategory = false }
    if let desired, field.font != desired { field.font = desired }
    // UIKit copies the text font into the leading symbol when field.font changes.
    // Keep the original symbol, using the bar's compact metrics inside its fixed height.
    if let bar, let magnifier, magnifier.image?.isSymbolImage == true,
       bar.image(for: .search, state: .normal) == nil {
      let compactTraits = UITraitCollection(preferredContentSizeCategory: .extraExtraLarge)
      let size = min(UIFont.preferredFont(forTextStyle: .body, compatibleWith: bar.traitCollection).pointSize,
                     UIFont.preferredFont(forTextStyle: .body, compatibleWith: compactTraits).pointSize)
      let configuration = (originalSymbol ?? .unspecified).applying(UIImage.SymbolConfiguration(pointSize: size))
      if magnifier.preferredSymbolConfiguration != configuration {
        magnifier.preferredSymbolConfiguration = configuration
        field.setNeedsLayout()
      }
    }
  }

  private func removeAccessory() {
    if let button = accessoryButton, field?.rightView === button {
      field?.rightView = savedRightView
      field?.rightViewMode = savedRightMode
    }
    savedRightView = nil
    accessoryButton = nil
    onAccessory = nil
  }

  private func restoreMinimumSize() {
    if let originalMinimumSize { field?.minimumFontSize = originalMinimumSize }
    originalMinimumSize = nil
  }

  private func restoreReturnKey() {
    if let field, let originalReturnKey, field.returnKeyType != originalReturnKey {
      field.returnKeyType = originalReturnKey
      if field.isFirstResponder { field.reloadInputViews() }
    }
    originalReturnKey = nil
  }

  func detach() {
    compactLayout.detach()
    boundsObservation = nil
    placeholderObservation = nil
    restorePrompt()
    restoreMinimumSize()
    restoreReturnKey()
    removeAccessory()
    fontObservation = nil
    if let field {
      if #available(iOS 17, *) {
        if let originalCategory { field.traitOverrides.preferredContentSizeCategory = originalCategory }
        else { field.traitOverrides.remove(UITraitPreferredContentSizeCategory.self) }
      }
      field.adjustsFontForContentSizeCategory = originalAdjusts
      field.font = original
    }
    magnifier?.preferredSymbolConfiguration = originalSymbol
    magnifier = nil
    originalSymbol = nil
    if let originalMargins { bar?.directionalLayoutMargins = originalMargins }
    originalMargins = nil
    bar = nil
    field = nil
    original = nil
    desired = nil
    originalCategory = nil
  }
}

/// UIKit takes back the navigation search field when it presents results. Only its
/// resting, standard-text portrait field uses the extra leading and trailing margin.
private final class NavigationCompactSearchLayout: NSObject, UISearchControllerDelegate {
  private weak var controller: UISearchController?
  private var activeObservation: NSKeyValueObservation?
  private var editingAction: UIAction?
  private var constraints: [NSLayoutConstraint] = []
  private weak var constrainedField: UISearchTextField?
  private var originalFrame: CGRect = .zero
  private var originalMask = true
  private var category: UIContentSizeCategory = .unspecified

  func update(_ next: UISearchController?, category: UIContentSizeCategory) {
    self.category = category
    if controller !== next {
      detach()
      controller = next
      guard let next else { return }
      // The navigation integration owns the search bar delegate. When the separate
      // controller delegate is available, it also reports completed system dismissals.
      if next.delegate == nil { next.delegate = self }
      let action = UIAction { [weak self] _ in self?.transitionChanged() }
      editingAction = action
      next.searchBar.searchTextField.addAction(action, for: [.editingDidBegin, .editingDidEnd])
      activeObservation = next.observe(\.isActive, options: [.new]) { [weak self] _, _ in
        self?.transitionChanged()
      }
      DispatchQueue.main.async { [weak self] in self?.apply() }
    }
    apply()
  }

  func willPresentSearchController(_ searchController: UISearchController) {
    restore()
  }

  func didDismissSearchController(_ searchController: UISearchController) {
    guard searchController === controller else { return }
    // UIKit restores or reparents its search field after the editing-end event.
    // Discard any earlier placement and measure the settled field in its own bar.
    restore()
    DispatchQueue.main.async { [weak self, weak searchController] in
      guard let self, let searchController, self.controller === searchController else { return }
      self.apply()
      searchController.searchBar.layoutIfNeeded()
    }
  }

  private func transitionChanged() {
    apply()
    DispatchQueue.main.async { [weak self] in
      guard let self else { return }
      if let transition = self.controller?.transitionCoordinator {
        transition.animate(alongsideTransition: nil) { [weak self] _ in self?.apply() }
      } else {
        self.apply()
      }
    }
  }

  func reconcileRestingFrame() {
    guard let inset = constraints.first?.constant, let field = constrainedField, let parent = field.superview,
          let controller, !controller.isActive, !field.isFirstResponder,
          !controller.isBeingPresented, !controller.isBeingDismissed else { return }
    let bar = controller.searchBar
    guard bar.searchTextField === field, let window = bar.window,
          window.bounds.height > window.bounds.width, bar.bounds.width > 0 else { return }
    let expected = CGRect(x: inset, y: PlatformLayout.compactSearchTopInset,
                          width: max(0, bar.bounds.width - 2 * inset), height: PlatformLayout.minimumHitTarget)
    let current = field.convert(field.bounds, to: bar)
    let tolerance = 1 / window.screen.scale
    guard abs(current.width - expected.width) > tolerance || abs(current.height - expected.height) > tolerance else { return }
    // The navigation transition can set the field's frame after Auto Layout has
    // already satisfied its constraints. Restore their public search-bar geometry.
    UIView.performWithoutAnimation { field.frame = bar.convert(expected, to: parent) }
  }

  private func apply() {
    guard let controller else { return }
    let bar = controller.searchBar
    let field = bar.searchTextField
    let traits = bar.window?.traitCollection
    let standardText = [.extraSmall, .small, .medium, .large].contains(category)
    guard standardText, let window = bar.window, traits?.userInterfaceIdiom == .phone,
          traits?.verticalSizeClass != .compact, window.bounds.height > window.bounds.width,
          !controller.isActive, !field.isFirstResponder else { restore(); return }
    if !constraints.isEmpty { reconcileRestingFrame(); return }
    guard field.bounds.width > 0, bar.bounds.width > 0 else { return }
    let native = field.convert(field.bounds, to: bar)
    let nativeInset = max(0, min(native.minX, bar.bounds.width - native.maxX))
    let inset = nativeInset + PlatformLayout.searchAccessoryMargin
    constrainedField = field
    originalFrame = field.frame
    originalMask = field.translatesAutoresizingMaskIntoConstraints
    field.translatesAutoresizingMaskIntoConstraints = false
    constraints = [
      field.leadingAnchor.constraint(equalTo: bar.leadingAnchor, constant: inset),
      field.trailingAnchor.constraint(equalTo: bar.trailingAnchor, constant: -inset),
      field.topAnchor.constraint(equalTo: bar.topAnchor, constant: PlatformLayout.compactSearchTopInset),
      field.heightAnchor.constraint(equalToConstant: PlatformLayout.minimumHitTarget)
    ]
    for constraint in constraints { constraint.priority = .required - 1 }
    NSLayoutConstraint.activate(constraints)
    field.superview?.setNeedsLayout()
    bar.setNeedsLayout()
  }

  private func restore() {
    guard !constraints.isEmpty else { return }
    NSLayoutConstraint.deactivate(constraints)
    constraints.removeAll()
    guard let field = constrainedField else { return }
    constrainedField = nil
    field.translatesAutoresizingMaskIntoConstraints = originalMask
    field.frame = originalFrame
    field.superview?.setNeedsLayout()
    controller?.searchBar.setNeedsLayout()
  }

  func detach() {
    restore()
    activeObservation = nil
    if let action = editingAction {
      controller?.searchBar.searchTextField.removeAction(action, for: [.editingDidBegin, .editingDidEnd])
    }
    editingAction = nil
    if controller?.delegate === self { controller?.delegate = nil }
    controller = nil
  }
}

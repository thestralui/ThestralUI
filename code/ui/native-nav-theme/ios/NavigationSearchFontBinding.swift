import UIKit

/// The router owns the search delegate and UISearchBar owns its text field.
/// Install optional commands on the navigation item beside the system editor.
@MainActor
final class NavigationSearchFontBinding {
  private weak var item: UINavigationItem?
  private weak var field: UISearchTextField?
  private var originalReturnKey: UIReturnKeyType?
  private var installedReturnKey: UIReturnKeyType?
  private var originalCorrection: UITextAutocorrectionType?
  private var appliedCorrection: UITextAutocorrectionType?
  private var originalSpelling: UITextSpellCheckingType?
  private var appliedSpelling: UITextSpellCheckingType?
  private var button: UIBarButtonItem?
  private var descriptor: [String: String]?
  private var onAccessory: (() -> Void)?

  func update(_ next: UINavigationItem?, submitKey: String? = nil,
              autoCorrect: Bool? = nil, spellCheck: Bool? = nil,
              accessory: [String: String]? = nil, onPress: (() -> Void)? = nil) {
    if next !== item { detach(); item = next }
    if next?.searchController?.searchBar.searchTextField !== field {
      restoreReturnKey()
      restoreProofreading()
      field = next?.searchController?.searchBar.searchTextField
    }
    if let submitKey, let field {
      if originalReturnKey == nil { originalReturnKey = field.returnKeyType }
      let key: UIReturnKeyType = submitKey == "return" ? .default : .search
      if field.returnKeyType != key {
        field.returnKeyType = key
        if field.isFirstResponder { field.reloadInputViews() }
      }
      installedReturnKey = key
    } else {
      restoreReturnKey()
    }
    if let field {
      if let autoCorrect {
        if originalCorrection == nil { originalCorrection = field.autocorrectionType }
        let value: UITextAutocorrectionType = autoCorrect ? .yes : .no
        if field.autocorrectionType != value { field.autocorrectionType = value }
        appliedCorrection = value
      } else { restoreCorrection() }
      if let spellCheck {
        if originalSpelling == nil { originalSpelling = field.spellCheckingType }
        let value: UITextSpellCheckingType = spellCheck ? .yes : .no
        if field.spellCheckingType != value { field.spellCheckingType = value }
        appliedSpelling = value
      } else { restoreSpelling() }
    }
    onAccessory = onPress
    if descriptor == accessory, let button, next?.rightBarButtonItems?.contains(button) == true { return }
    removeAccessory()
    guard let next, let label = accessory?["label"] else { return }
    let image = accessory?["systemImage"].flatMap { UIImage(systemName: $0) }
    let action = UIAction { [weak self] _ in self?.onAccessory?() }
    let command = UIBarButtonItem(title: label, image: image, primaryAction: action, menu: nil)
    command.accessibilityLabel = label
    command.accessibilityIdentifier = accessory?["id"]
    descriptor = accessory
    button = command
    next.rightBarButtonItems = (next.rightBarButtonItems ?? []) + [command]
  }

  private func removeAccessory() {
    if let button, let existing = item?.rightBarButtonItems, existing.contains(button) {
      item?.rightBarButtonItems = existing.filter { $0 !== button }
    }
    descriptor = nil
    button = nil
  }

  private func restoreReturnKey() {
    if let field, let originalReturnKey, field.returnKeyType == installedReturnKey,
       field.returnKeyType != originalReturnKey {
      field.returnKeyType = originalReturnKey
      if field.isFirstResponder { field.reloadInputViews() }
    }
    originalReturnKey = nil
    installedReturnKey = nil
  }

  private func restoreCorrection() {
    if let originalCorrection, let field, field.autocorrectionType == appliedCorrection {
      field.autocorrectionType = originalCorrection
    }
    originalCorrection = nil
    appliedCorrection = nil
  }

  private func restoreSpelling() {
    if let originalSpelling, let field, field.spellCheckingType == appliedSpelling {
      field.spellCheckingType = originalSpelling
    }
    originalSpelling = nil
    appliedSpelling = nil
  }

  private func restoreProofreading() {
    restoreCorrection()
    restoreSpelling()
  }

  func detach() {
    restoreProofreading()
    restoreReturnKey()
    removeAccessory()
    item = nil
    onAccessory = nil
    field = nil
  }
}

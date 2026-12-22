import UIKit

@main
struct NavigationSearchFontTests {
  @MainActor static func main() {
    for direction in [UISemanticContentAttribute.forceLeftToRight, .forceRightToLeft] {
      for width: CGFloat in [320, 402, 834, 320] {
        for category: UIContentSizeCategory in [.extraSmall, .large, .extraExtraExtraLarge, .accessibilityExtraExtraExtraLarge] {
          verifySystemField(width: width, direction: direction, category: category)
        }
      }
    }
    checkReturnKeyOwnership()
    print("Passed search geometry, return keys, native accessory actions, router ownership and accessibility sizes.")
  }

  @MainActor private static func verifySystemField(
    width: CGFloat, direction: UISemanticContentAttribute, category: UIContentSizeCategory
  ) {
    let window = UIWindow(frame: CGRect(x: 0, y: 0, width: width, height: 800))
    window.traitOverrides.preferredContentSizeCategory = category
    window.updateTraitsIfNeeded()
    let item = UINavigationItem(title: "Search")
    let controller = UISearchController(searchResultsController: nil)
    item.searchController = controller
    let bar = controller.searchBar
    bar.semanticContentAttribute = direction
    bar.frame = CGRect(x: 0, y: 0, width: width, height: 56)
    window.addSubview(bar)
    let field = bar.searchTextField
    let prompt = direction == .forceRightToLeft
      ? "ابحث عن الأطباق والمطاعم القريبة منك"
      : "Search for a place, a restaurant or a favourite dish"
    bar.placeholder = prompt
    field.text = "42"
    field.accessibilityHint = "Enter a query"
    let symbol = UIImage(systemName: "binoculars")!
    bar.setImage(symbol, for: .search, state: .normal)
    let existing = UIBarButtonItem(systemItem: .add)
    item.rightBarButtonItems = [existing]
    bar.layoutIfNeeded()
    let before = field.convert(field.bounds, to: bar)
    let font = field.font, minimum = field.minimumFontSize
    let auto = field.adjustsFontForContentSizeCategory
    let margins = bar.directionalLayoutMargins
    let rightView = field.rightView, mode = field.rightViewMode
    let original = field.returnKeyType
    let autoresizing = field.translatesAutoresizingMaskIntoConstraints
    let originalSymbol = (field.leftView as? UIImageView)?.preferredSymbolConfiguration
    let binding = NavigationSearchFontBinding()
    let details = ["id": "ask", "label": "Ask", "systemImage": "questionmark.circle"]
    var taps = 0
    for key in ["return", "search", "return"] {
      binding.update(item, submitKey: key, accessory: details) { taps += 1 }
      let command = item.rightBarButtonItems!.last!
      // Repeated layout should update the callback without creating another command.
      binding.update(item, submitKey: key, accessory: details) { taps += 2 }
      precondition(item.rightBarButtonItems!.count == 2)
      precondition(item.rightBarButtonItems!.first === existing && item.rightBarButtonItems!.last === command)
      precondition(command.customView == nil && command.image?.isSymbolImage == true)
      precondition(command.accessibilityIdentifier == "ask" && command.accessibilityLabel == "Ask")
      UIButton().sendAction(command.primaryAction!)
      precondition(taps == 2)
      taps = 0
      bar.setNeedsLayout()
      bar.layoutIfNeeded()
      precondition(field.returnKeyType == (key == "return" ? .default : .search))
      precondition(field.placeholder == prompt && field.text == "42" && field.accessibilityHint == "Enter a query")
      precondition(field.font == font && field.minimumFontSize == minimum && field.adjustsFontForContentSizeCategory == auto)
      precondition(!field.traitOverrides.contains(UITraitPreferredContentSizeCategory.self))
      precondition(field.translatesAutoresizingMaskIntoConstraints == autoresizing)
      precondition(field.convert(field.bounds, to: bar) == before)
      precondition(field.rightView === rightView && field.rightViewMode == mode)
      precondition(bar.directionalLayoutMargins == margins && bar.image(for: .search, state: .normal) === symbol)
      precondition((field.leftView as? UIImageView)?.preferredSymbolConfiguration == originalSymbol)
      precondition(controller.delegate == nil)
    }
    binding.detach()
    precondition(item.rightBarButtonItems!.count == 1 && item.rightBarButtonItem === existing)
    precondition(field.returnKeyType == original && field.rightView === rightView)
  }

  @MainActor private static func checkReturnKeyOwnership() {
    let item = UINavigationItem()
    let first = UISearchController(searchResultsController: nil)
    let replacement = UISearchController(searchResultsController: nil)
    let binding = NavigationSearchFontBinding()
    let details = ["id": "move", "label": "Move"]
    let field = first.searchBar.searchTextField
    field.returnKeyType = .go
    field.autocorrectionType = .yes
    field.spellCheckingType = .yes
    item.searchController = first
    binding.update(item, submitKey: "return", autoCorrect: false, spellCheck: false, accessory: details)
    precondition(field.autocorrectionType == .no && field.spellCheckingType == .no)
    precondition(field.returnKeyType == .default)
    item.searchController = replacement
    binding.update(item, submitKey: "return", accessory: details)
    precondition(field.autocorrectionType == .yes && field.spellCheckingType == .yes)
    precondition(field.returnKeyType == .go && replacement.searchBar.searchTextField.returnKeyType == .default)
    replacement.searchBar.searchTextField.returnKeyType = .send
    let external = UIBarButtonItem(systemItem: .cancel)
    item.rightBarButtonItems = [external]
    binding.detach()
    precondition(replacement.searchBar.searchTextField.returnKeyType == .send)
    precondition(item.rightBarButtonItem === external)
    binding.update(item, submitKey: "search", accessory: details)
    binding.update(nil)
    precondition(item.rightBarButtonItems!.count == 1 && item.rightBarButtonItem === external)
    precondition(replacement.searchBar.searchTextField.returnKeyType == .send)
  }
}

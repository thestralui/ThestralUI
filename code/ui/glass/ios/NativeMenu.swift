import UIKit

@MainActor
final class NativeMenu {
  typealias Items = [[String: Any]]
  typealias Action = (String) -> Void
  typealias Deferred = (String, String) -> Void

  var items: Items = [] {
    didSet { revision += 1 }
  }
  private var single = false
  private var revision = 0
  private static var requests: [String: (Items) -> Void] = [:]

  static func resolve(_ request: String, items: Items) {
    requests.removeValue(forKey: request)?(items)
  }

  // UIKit can update the title and checkmark after invoking the action. Bind
  // both callbacks to this menu so a later prop commit wins the race.
  func install(on button: UIButton, singleSelection: Bool, onAction: @escaping Action,
               onDeferred: @escaping Deferred, reconcile: @escaping () -> Void) -> () -> Void {
    // An action may refresh the same menu before UIKit finishes dismissal.
    // Only new props retire the callback for that presentation.
    if single != singleSelection {
      single = singleSelection
      revision += 1
    }
    let installed = revision
    let restore = { [weak self] in
      guard singleSelection else { return }
      DispatchQueue.main.async { [weak self] in
        if self?.revision == installed { reconcile() }
      }
    }
    button.changesSelectionAsPrimaryAction = singleSelection && !items.isEmpty
    button.menu = items.isEmpty ? nil : makeMenu(singleSelection: singleSelection,
      onAction: { [weak self] id in
        guard !singleSelection || self?.revision == installed else { return }
        onAction(id)
        restore()
      }, onDeferred: onDeferred)
    return restore
  }

  // Inline sections do not add a navigation level. Resolve every ID against
  // its parent so a removed, disabled or moved row cannot open another branch.
  private static func submenu(_ id: String, in nodes: Items) -> [String: Any]? {
    for node in nodes where node["disabled"] as? Bool != true {
      switch node["type"] as? String {
      case "section", "group":
        if let found = submenu(id, in: node["items"] as? Items ?? []) { return found }
      case "submenu":
        if node["id"] as? String == id { return node }
      default: break
      }
    }
    return nil
  }

  func makeMenu(singleSelection: Bool = false, submenuPath: [String]? = nil,
                navigate: @escaping ([String]) -> Void = { _ in },
                onAction: @escaping Action, onDeferred: @escaping Deferred) -> UIMenu {
    var nodes = items
    var path: [String] = []
    var title = ""
    for id in submenuPath ?? [] {
      guard let branch = Self.submenu(id, in: nodes), let children = branch["items"] as? Items else { break }
      path.append(id)
      nodes = children
      title = branch["title"] as? String ?? ""
    }
    var children = Self.elements(nodes, onAction: onAction, onDeferred: onDeferred,
                                 enter: submenuPath == nil ? nil : { id in navigate(path + [id]) })
    if !path.isEmpty {
      let back = UIAction(title: title, image: UIImage(systemName: "chevron.backward"),
                          attributes: .keepsMenuPresented) { _ in navigate(Array(path.dropLast())) }
      children.insert(back, at: 0)
    }
    return UIMenu(options: singleSelection ? .singleSelection : [], children: children)
  }

  private static func elements(
    _ nodes: Items, onAction: @escaping Action, onDeferred: @escaping Deferred,
    enter: Action? = nil
  ) -> [UIMenuElement] {
    nodes.compactMap { node in
      guard let id = node["id"] as? String else { return nil }
      let identifier = node["identifier"] as? String ?? id
      let kind = node["type"] as? String
      let title = node["title"] as? String ?? ""
      let image = (node["systemImage"] as? String).flatMap { UIImage(systemName: $0) }
      switch kind {
      case "section", "group", "submenu":
        if kind == "submenu", let enter {
          var attributes: UIMenuElement.Attributes = .keepsMenuPresented
          if node["disabled"] as? Bool == true { attributes.insert(.disabled) }
          return UIAction(title: title, image: image ?? UIImage(systemName: "chevron.forward"),
                          identifier: .init(identifier), attributes: attributes) { _ in enter(id) }
        }
        let children = elements(node["items"] as? Items ?? [], onAction: onAction, onDeferred: onDeferred, enter: enter)
        return UIMenu(title: title, image: image, identifier: .init(identifier),
                      options: kind == "submenu" ? [] : .displayInline, children: children)
      case "deferred":
        return UIDeferredMenuElement.uncached { completion in
          let request = UUID().uuidString
          requests[request] = { items in
            completion(elements(items, onAction: onAction, onDeferred: onDeferred))
          }
          onDeferred(id, request)
          // A bridge may be torn down while a request is loading.
          DispatchQueue.main.asyncAfter(deadline: .now() + 30) { resolve(request, items: []) }
        }
      default:
        var attributes: UIMenuElement.Attributes = []
        if node["disabled"] as? Bool == true { attributes.insert(.disabled) }
        if node["destructive"] as? Bool == true { attributes.insert(.destructive) }
        let state: UIMenuElement.State
        switch node["state"] as? String {
        case "on": state = .on
        case "mixed": state = .mixed
        default: state = .off
        }
        let action = UIAction(title: title, image: image, identifier: .init(identifier),
                              attributes: attributes, state: state) { _ in onAction(id) }
        action.accessibilityIdentifier = identifier
        if let label = node["accessibilityLabel"] as? String { action.accessibilityLabel = label }
        return action
      }
    }
  }
}

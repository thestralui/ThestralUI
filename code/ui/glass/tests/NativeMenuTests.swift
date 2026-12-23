import UIKit

@main
struct NativeMenuTests {
  @MainActor
  static func main() {
    let owner = NativeMenu()
    owner.items = [
      ["type": "section", "id": "cities", "title": "Cities", "items": [
        ["id": "city", "identifier": "current-city", "title": "Dubai", "state": "on", "systemImage": "map",
         "accessibilityLabel": "Dubai city centre"],
      ]],
      ["type": "group", "id": "actions", "items": [
        ["type": "submenu", "title": "Manage", "id": "more", "items": [
          ["id": "remove", "title": "Remove", "disabled": true, "destructive": true, "state": "mixed"],
        ]],
      ]],
      ["type": "deferred", "id": "nearby"],
    ]
    let menu = owner.makeMenu(onAction: { _ in }, onDeferred: { _, _ in })
    precondition(menu.children.count == 3 && !menu.options.contains(.singleSelection))
    let choices = NativeMenu()
    choices.items = [["id": "walk", "title": "Walking"], ["id": "tram", "title": "Transit", "state": "on"]]
    let popup = choices.makeMenu(singleSelection: true, onAction: { _ in }, onDeferred: { _, _ in })
    precondition(popup.options.contains(.singleSelection))
    precondition((popup.children[1] as? UIAction)?.state == .on)
    let section = menu.children[0] as! UIMenu
    precondition(section.options.contains(.displayInline) && section.title == "Cities")
    let city = section.children[0] as! UIAction
    precondition(city.state == .on && city.image != nil && city.title == "Dubai")
    precondition(city.accessibilityLabel == "Dubai city centre")
    precondition(city.identifier.rawValue == "current-city" && city.accessibilityIdentifier == "current-city")
    let group = menu.children[1] as! UIMenu
    precondition(group.options.contains(.displayInline) && group.title.isEmpty)
    let submenu = group.children[0] as! UIMenu
    precondition(!submenu.options.contains(.displayInline) && submenu.title == "Manage")
    let remove = submenu.children[0] as! UIAction
    precondition(remove.state == .mixed && remove.attributes.contains([.disabled, .destructive]))
    precondition(menu.children[2] is UIDeferredMenuElement)
    print("UIKit sections, inline groups, submenus, symbols, action identifiers, states, roles and deferred elements passed.")
  }
}

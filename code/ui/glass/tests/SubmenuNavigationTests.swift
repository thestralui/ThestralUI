import UIKit
import XCTest

final class SubmenuNavigationTests: XCTestCase {
  @MainActor func testMenuResolvesNestedStableIDsAndReportsBothDirections() throws {
    let menu = NativeMenu()
    let leaf: NativeMenu.Items = [["id": "save", "title": "Save", "state": "on"]]
    let nested: NativeMenu.Items = [["id": "places", "type": "submenu", "title": "Places", "items": leaf]]
    let roots: NativeMenu.Items = [["id": "more", "type": "submenu", "title": "More", "items": nested]]
    menu.items = [["id": "section", "type": "section", "items": roots]]
    var events: [[String]] = []
    var actions: [String] = []
    func level(_ path: [String]) -> UIMenu {
      menu.makeMenu(submenuPath: path, navigate: { events.append($0) },
                    onAction: { actions.append($0) }, onDeferred: { _, _ in })
    }
    func invoke(_ element: UIMenuElement) throws {
      let action = try XCTUnwrap(element as? UIAction)
      let control = UIButton()
      control.addAction(action, for: .primaryActionTriggered)
      control.sendActions(for: .primaryActionTriggered)
    }
    let more = level(["more"])
    XCTAssertEqual(more.children.map(\.title), ["More", "Places"])
    try invoke(XCTUnwrap(more.children.last))
    let places = level(["more", "places"])
    XCTAssertEqual(places.children.map(\.title), ["Places", "Save"])
    XCTAssertEqual((places.children.last as? UIAction)?.state, .on)
    try invoke(XCTUnwrap(places.children.first))
    try invoke(XCTUnwrap(places.children.last))
    XCTAssertEqual(events, [["more", "places"], ["more"]])
    XCTAssertEqual(actions, ["save"])
    XCTAssertEqual(level(["more", "removed"]).children.map(\.title), ["More", "Places"])
  }
}

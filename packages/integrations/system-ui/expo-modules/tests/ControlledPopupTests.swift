import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class ControlledPopupTests: XCTestCase {
  @MainActor func testRejectionAcceptanceAndReopening() async throws {
    let popup = Popup()
    popup.render("Walking")
    let action = try XCTUnwrap(popup.button.menu?.children.last as? UIAction)
    let dismissed = popup.dismiss
    popup.button.sendAction(action)
    // Simulate UIKit's automatic selection after the handler returns.
    popup.button.configuration?.title = "Transit"
    await afterAction()
    XCTAssertEqual(popup.events, ["Transit"])
    popup.checkSelection("Walking")
    // The original presentation can finish after the action has refreshed it.
    popup.button.configuration?.title = "Transit"
    dismissed()
    await afterAction()
    popup.checkSelection("Walking")

    popup.button.sendAction(try XCTUnwrap(popup.button.menu?.children.last as? UIAction))
    popup.render("Transit")
    await afterAction()
    popup.checkSelection("Transit")
    XCTAssertEqual(popup.events, ["Transit", "Transit"])

    // Dismissal without another choice must also reapply the committed title.
    popup.button.configuration?.title = "Walking"
    popup.dismiss()
    await afterAction()
    popup.checkSelection("Transit")
  }

  @MainActor func testObsoleteActionAndDismissalCannotReconfigureAnotherMenu() async throws {
    let popup = Popup()
    popup.render("Walking")
    let oldAction = try XCTUnwrap(popup.button.menu?.children.last as? UIAction)
    let oldDismiss = popup.dismiss
    popup.render("Transit")
    let currentMenu = popup.button.menu
    popup.button.sendAction(oldAction)
    oldDismiss()
    await afterAction()
    XCTAssertTrue(popup.button.menu === currentMenu)
    XCTAssertTrue(popup.events.isEmpty)
    popup.checkSelection("Transit")
  }

  @MainActor private func afterAction() async {
    await withCheckedContinuation { continuation in
      DispatchQueue.main.async { continuation.resume() }
    }
  }
}

@MainActor private final class Popup {
  let button = UIButton(configuration: .plain())
  let menu = NativeMenu()
  var events: [String] = []
  var dismiss: () -> Void = {}
  func render(_ committed: String) {
    menu.items = ["Walking", "Transit"].map { title in
      ["id": title, "title": title, "state": title == committed ? "on" : "off"]
    }
    configure(committed)
  }

  private func configure(_ committed: String) {
    button.configuration?.title = committed
    dismiss = menu.install(on: button, singleSelection: true,
      onAction: { [weak self] id in self?.events.append(id) },
      onDeferred: { _, _ in },
      reconcile: { [weak self] in self?.configure(committed) })
  }

  func checkSelection(_ title: String) {
    XCTAssertTrue(button.changesSelectionAsPrimaryAction)
    XCTAssertEqual(button.configuration?.title, title)
    XCTAssertEqual(button.menu?.children.compactMap { item -> String? in
      guard let action = item as? UIAction, action.state == .on else { return nil }
      return action.title
    }, [title])
  }
}

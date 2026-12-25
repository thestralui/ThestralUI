import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class AlertLifetimeTests: XCTestCase {
  @MainActor func testCloseAndUnmountOnlyDismissTheirOwnRequest() async throws {
    let host = AlertHost()
    defer { host.stop() }
    try host.show("alert-1")
    await host.settle()
    host.sessions.dismissAlert("toast-1")
    XCTAssertEqual(host.visible, "alert-1")
    host.sessions.dismissAlert("alert-1")
    host.sessions.dismissAlert("alert-1")
    await host.settle()
    XCTAssertNil(host.visible)
    try host.show("alert-2")
    await host.settle()
    host.sessions.dismissAlert("alert-1")
    XCTAssertEqual(host.visible, "alert-2")
    host.sessions.close()
    await host.settle()
    XCTAssertNil(host.visible)
    XCTAssertEqual(host.cancelled, ["alert-1", "alert-2"])
  }

  @MainActor func testDismissReplaceAndDisposeWhilePresentingActionToasts() async throws {
    let host = AlertHost()
    defer { host.stop() }
    try host.show("toast-1")
    host.sessions.dismissAlert("toast-1")
    try host.show("toast-2")
    host.sessions.dismissAlert("toast-2")
    try host.show("toast-3")
    await host.settle()
    XCTAssertEqual(host.visible, "toast-3")
    XCTAssertEqual(host.cancelled.sorted(), ["toast-1", "toast-2"])
    host.sessions.dismissAlert("toast-1")
    XCTAssertEqual(host.visible, "toast-3")
    host.sessions.dismissAlert("toast-3")
    await host.settle()
    XCTAssertNil(host.visible)
    XCTAssertEqual(host.cancelled.sorted(), ["toast-1", "toast-2", "toast-3"])
    try host.show("alert-4")
    host.sessions.dismissAlert("toast-3")
    await host.settle()
    XCTAssertEqual(host.visible, "alert-4")
  }
}

@MainActor private final class AlertHost {
  let sessions = PresentationSessions()
  let root = UIViewController()
  let window: UIWindow
  var cancelled: [String] = []
  var visible: String? { (root.presentedViewController as? UIAlertController)?.title }

  init() {
    if let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first {
      window = UIWindow(windowScene: scene)
    } else {
      window = UIWindow(frame: UIScreen.main.bounds)
    }
    window.rootViewController = root
    window.makeKeyAndVisible()
  }

  func show(_ id: String) throws {
    let request: [String: Any] = ["id": id, "title": id, "actions": [["id": "go", "title": "Go"]]]
    try sessions.start("alert", request: request, root: root) { [weak self] result in
      do {
        let data = try result.get()
        XCTAssertTrue(data["action"] is NSNull)
        self?.cancelled.append(id)
      } catch { XCTFail(String(describing: error)) }
    }
  }

  func settle() async {
    // Allow UIKit's real presentation and any queued dismissal to complete.
    for _ in 0..<100 {
      await Task.yield()
      if let sheet = root.presentedViewController,
         sheet.isBeingPresented || sheet.isBeingDismissed {
        try? await Task.sleep(nanoseconds: 20_000_000)
      } else { break }
    }
  }

  func stop() {
    sessions.close()
    window.isHidden = true
  }
}

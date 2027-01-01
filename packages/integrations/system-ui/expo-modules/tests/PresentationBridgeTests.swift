import UIKit
import XCTest
#if canImport(ThestralGlass)
@testable import ThestralGlass
#endif

final class PresentationBridgeTests: XCTestCase {
  @MainActor private func makeWindow() -> (UIWindow, UIViewController) {
    let root = UIViewController()
    let window: UIWindow
    if let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first {
      window = UIWindow(windowScene: scene)
    } else {
      window = UIWindow(frame: UIScreen.main.bounds)
    }
    window.rootViewController = root
    window.makeKeyAndVisible()
    return (window, root)
  }

  @MainActor private func dialog(in root: UIViewController, height: CGFloat?) -> PresentationContentView {
    let owner = PresentationContentView(appContext: nil)
    owner.prefersFormSheet = true
    owner.points = PresentationDetents([["type": "fit"]])
    owner.fitHeight = height
    owner.skipNextAnimation = true
    owner.wantsOpen = true
    root.view.addSubview(owner)
    owner.commitProps()
    return owner
  }

  @MainActor private func waitFor(_ predicate: () -> Bool) async {
    for _ in 0..<250 {
      if predicate() { return }
      try? await Task.sleep(nanoseconds: 20_000_000)
    }
    XCTFail("The expected UIKit presentation state was never committed")
  }

  @MainActor func testDialogCloseHandlerOwnsVoiceOverThroughRemovalOnlyForItsOpening() {
    let owner = PresentationContentView(appContext: nil)
    owner.prefersFormSheet = true
    owner.wantsOpen = true
    owner.commitProps()
    XCTAssertTrue(owner.restoresVoiceOverFocus)
    owner.managesCloseFocus = true
    owner.commitProps()
    XCTAssertFalse(owner.restoresVoiceOverFocus)
    // The close commit may clear the callback as the body leaves.
    owner.wantsOpen = false
    owner.managesCloseFocus = false
    owner.commitProps()
    XCTAssertFalse(owner.restoresVoiceOverFocus)
    owner.wantsOpen = true
    owner.commitProps()
    XCTAssertTrue(owner.restoresVoiceOverFocus)
  }

  @MainActor func testPendingFitWaitsForARealMeasurementIncludingZeroAndHonorsCancellation() async {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let owner = dialog(in: root, height: nil)
    await Task.yield()
    await Task.yield()
    XCTAssertNil(root.presentedViewController)
    owner.wantsOpen = false
    owner.commitProps()
    await Task.yield()
    await Task.yield()
    owner.fitHeight = 148
    owner.commitProps()
    await Task.yield()
    XCTAssertNil(root.presentedViewController)
    owner.fitHeight = nil
    owner.wantsOpen = true
    owner.commitProps()
    await Task.yield()
    await Task.yield()
    XCTAssertNil(root.presentedViewController)
    owner.fitHeight = 0
    owner.commitProps()
    await waitFor { root.presentedViewController is PresentationContentController }
    owner.wantsOpen = false
    owner.commitProps()
    await waitFor { root.presentedViewController == nil }
  }

  @MainActor func testClosingTheLowerOwnerDoesNotDismissOrDisableTheUpperWindow() async throws {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let lower = dialog(in: root, height: 230)
    await waitFor { root.presentedViewController?.viewIfLoaded?.window != nil }
    let first = try XCTUnwrap(root.presentedViewController)
    let upper = dialog(in: root, height: 180)
    await waitFor { first.presentedViewController?.viewIfLoaded?.window != nil }
    let second = try XCTUnwrap(first.presentedViewController)
    let field = UITextField(frame: CGRect(x: 20, y: 20, width: 200, height: 44))
    second.view.addSubview(field)
    lower.wantsOpen = false
    lower.commitProps()
    await waitFor { (second as? PresentationContentController)?.afterRemoval != nil }
    XCTAssertTrue(first.presentedViewController === second)
    XCTAssertFalse(second.isBeingDismissed)
    XCTAssertTrue(field.becomeFirstResponder())
    field.insertText("still active")
    XCTAssertEqual(field.text, "still active")
    upper.wantsOpen = false
    upper.commitProps()
    await waitFor { root.presentedViewController == nil }
  }

  @MainActor func testSheetBackgroundInteractionFollowsLiveModalityAndInstalledDetents() async throws {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let owner = PresentationContentView(appContext: nil)
    let page = UIButton(type: .system)
    page.frame = CGRect(x: 40, y: 110, width: 180, height: 48)
    page.setTitle("Page action", for: .normal)
    root.view.addSubview(page)
    let location = page.convert(CGPoint(x: 60, y: 20), to: window)
    owner.points = PresentationDetents([["type": "percent", "value": 100], ["type": "percent", "value": 50]])
    owner.position = 1
    owner.allowBackgroundInteraction = true
    owner.skipNextAnimation = true
    owner.wantsOpen = true
    root.view.addSubview(owner)
    owner.commitProps()
    await waitFor { root.presentedViewController?.viewIfLoaded?.window != nil }
    let sheet = try XCTUnwrap(root.presentedViewController?.sheetPresentationController)
    XCTAssertEqual(sheet.largestUndimmedDetentIdentifier, .large)
    await waitFor { window.hitTest(location, with: nil)?.isDescendant(of: page) == true }
    owner.locked = true
    owner.commitProps()
    await waitFor { sheet.detents.count == 1 }
    XCTAssertEqual(sheet.largestUndimmedDetentIdentifier, .medium)
    owner.allowBackgroundInteraction = false
    owner.commitProps()
    await waitFor { sheet.largestUndimmedDetentIdentifier == nil }
    await waitFor { window.hitTest(location, with: nil)?.isDescendant(of: page) == false }
    XCTAssertTrue(root.presentedViewController?.sheetPresentationController === sheet)
    owner.wantsOpen = false
    owner.commitProps()
    await waitFor { root.presentedViewController == nil }
  }

  @MainActor func testDialogAppearanceAndTransitionsAreIndependentOfViewportOnReopen() async {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let owner = dialog(in: root, height: 180)
    let editor = UITextField(frame: CGRect(x: 20, y: 20, width: 200, height: 44))
    owner.mountChildComponentView(editor, index: 0)
    var events: [String] = []
    owner.onTransition.onEventSent = { data in
      let end = data["finished"] as? Bool
      events.append("\(data["cause"] as? String ?? "") \(data["phase"] as? String ?? "")" +
        (end.map { " \($0)" } ?? ""))
    }
    owner.onAppear.onEventSent = { _ in
      XCTAssertFalse(root.presentedViewController?.isBeingPresented ?? true)
      XCTAssertTrue(editor.becomeFirstResponder())
      XCTAssertTrue(editor.isFirstResponder)
      editor.insertText("a")
      XCTAssertTrue(editor.resignFirstResponder())
      events.append("appeared")
    }
    owner.onRemoved.onEventSent = { _ in events.append("removed") }
    for visit in 1...2 {
      owner.wantsOpen = true
      owner.commitProps()
      await waitFor { events.filter { $0 == "appeared" }.count == visit }
      root.presentedViewController?.view.setNeedsLayout()
      root.presentedViewController?.view.layoutIfNeeded()
      owner.wantsOpen = false
      owner.commitProps()
      await waitFor { events.filter { $0 == "removed" }.count == visit }
    }
    let expected = ["enter start", "enter end true", "appeared", "exit start", "exit end true", "removed"]
    XCTAssertEqual(events, expected + expected)
    XCTAssertEqual(editor.text, "aa")
  }

  @MainActor func testInterruptedEntranceDoesNotReportAppearance() async {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let owner = dialog(in: root, height: 160)
    var cancelled = false
    var removed = false
    owner.onAppear.onEventSent = { _ in XCTFail("Cancelled opening appeared") }
    owner.onRemoved.onEventSent = { _ in removed = true }
    owner.onTransition.onEventSent = { event in
      guard event["cause"] as? String == "enter" else { return }
      if event["phase"] as? String == "start" {
        owner.wantsOpen = false
        owner.commitProps()
      } else {
        cancelled = event["finished"] as? Bool == false
      }
    }
    await waitFor { removed }
    owner.onTransition.onEventSent = nil
    XCTAssertTrue(cancelled)
  }

  @MainActor func testNonModalDialogAllowsBackgroundHitsUntilModalityChanges() async throws {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let button = UIButton(frame: CGRect(x: 20, y: 112, width: 160, height: 48))
    root.view.addSubview(button)
    let point = button.convert(CGPoint(x: 80, y: 24), to: window)
    let owner = dialog(in: root, height: 180)
    owner.allowBackgroundInteraction = true
    owner.commitProps()
    await waitFor { root.presentedViewController?.viewIfLoaded?.window != nil }
    let controller = try XCTUnwrap(root.presentedViewController)
    let sheet = try XCTUnwrap(controller.sheetPresentationController)
    XCTAssertEqual(sheet.largestUndimmedDetentIdentifier, sheet.detents.last?.identifier)
    XCTAssertFalse(controller.view.accessibilityViewIsModal)
    await waitFor { window.hitTest(point, with: nil)?.isDescendant(of: button) == true }
    owner.allowBackgroundInteraction = false
    owner.commitProps()
    await waitFor { sheet.largestUndimmedDetentIdentifier == nil }
    await waitFor { window.hitTest(point, with: nil)?.isDescendant(of: button) == false }
    XCTAssertTrue(controller.view.accessibilityViewIsModal)
    XCTAssertTrue(controller === root.presentedViewController)
    owner.wantsOpen = false
    owner.commitProps()
    await waitFor { root.presentedViewController == nil }
  }

  @MainActor func testOpenPopoverTracksNewAnchorRectsAndIdentifiersWithoutReplacingTheController() async throws {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    let owner = PresentationContentView(appContext: nil)
    let button = UIButton(frame: CGRect(x: 30, y: 80, width: 90, height: 44))
    button.accessibilityIdentifier = "destination"
    root.view.addSubview(button)
    owner.isPopover = true
    owner.anchorRect = CGRect(x: 10, y: 40, width: 44, height: 44)
    owner.skipNextAnimation = true
    owner.wantsOpen = true
    root.view.addSubview(owner)
    owner.commitProps()
    await waitFor { root.presentedViewController?.viewIfLoaded?.window != nil }
    let popover = try XCTUnwrap(root.presentedViewController?.popoverPresentationController)
    let moved = CGRect(x: 120, y: 110, width: 72, height: 48)
    owner.anchorRect = moved
    owner.commitProps()
    await waitFor { popover.sourceView === window && popover.sourceRect == moved }
    owner.anchorRect = nil
    owner.anchorID = "destination"
    owner.commitProps()
    await waitFor { popover.sourceView === button && popover.sourceRect == button.bounds }
    XCTAssertTrue(root.presentedViewController?.popoverPresentationController === popover)
    owner.wantsOpen = false
    owner.commitProps()
    await waitFor { root.presentedViewController == nil }
  }

  @MainActor func testEachRequestedSidePointsItsArrowBackAtTheTrigger() {
    XCTAssertEqual(SystemPresentations.arrow(for: "top"), .down)
    XCTAssertEqual(SystemPresentations.arrow(for: "bottom"), .up)
    XCTAssertEqual(SystemPresentations.arrow(for: "left"), .right)
    XCTAssertEqual(SystemPresentations.arrow(for: "right"), .left)
    XCTAssertEqual(SystemPresentations.arrow(for: nil), .any)
  }

  @MainActor func testTheSameOwnedEditorMovesBetweenTargetsAndBackInline() throws {
    let (window, root) = makeWindow()
    defer { window.isHidden = true }
    func endpoint(_ destination: Bool) -> PortalRelayView {
      let view = PortalRelayView(appContext: nil)
      view.portalName = "body"
      view.destination = destination
      view.frame = root.view.bounds
      root.view.addSubview(view)
      return view
    }
    let source = endpoint(false)
    let first = endpoint(true)
    let body = UIScrollView(frame: root.view.bounds)
    body.contentSize = CGSize(width: body.bounds.width, height: 2000)
    let field = UITextField(frame: CGRect(x: 10, y: 80, width: 140, height: 44))
    field.text = "Typed text"
    body.addSubview(field)
    source.mountChildComponentView(body, index: 0)
    XCTAssertTrue(body.superview === first)
    body.contentOffset.y = 55
    XCTAssertTrue(field.becomeFirstResponder())
    let range = NSRange(location: 1, length: 3)
    let start = try XCTUnwrap(field.position(from: field.beginningOfDocument, offset: range.location))
    let end = try XCTUnwrap(field.position(from: start, offset: range.length))
    field.selectedTextRange = field.textRange(from: start, to: end)
    let second = endpoint(true)
    first.removeFromSuperview()
    XCTAssertTrue(body.superview === second)
    source.passThrough = true
    source.connect()
    XCTAssertTrue(body.superview === source)
    XCTAssertTrue(field.isFirstResponder)
    XCTAssertEqual(body.contentOffset.y, 55)
    XCTAssertEqual(field.text, "Typed text")
    let selected = try XCTUnwrap(field.selectedTextRange)
    XCTAssertEqual(field.text(in: selected), "ype")
    source.unmountChildComponentView(body, index: 0)
    XCTAssertNil(body.superview)
  }
}

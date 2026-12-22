import UIKit

@main
struct PresentationDetentsTests {
  @MainActor
  static func main() {
    let controller = UIViewController()
    controller.modalPresentationStyle = .pageSheet
    let sheet = controller.sheetPresentationController!
    controller.overrideUserInterfaceStyle = .dark
    SystemPresentations.styleContent(controller, sheet: sheet, anchored: false)
    if #available(iOS 17, *) { precondition(sheet.traitOverrides.userInterfaceStyle == .dark) }
    if #available(iOS 26.1, *) { precondition(sheet.backgroundEffect == nil) }
    let points = PresentationDetents([
      ["type": "percent", "value": 100], ["type": "percent", "value": 50]
    ])
    points.configure(sheet, position: 1, locked: false) { 260 }
    precondition(sheet.detents.map(\.identifier) == [.medium, .large])
    precondition(sheet.selectedDetentIdentifier == .medium)
    precondition(sheet.prefersGrabberVisible && sheet.prefersScrollingExpandsWhenScrolledToEdge)
    points.configure(sheet, position: 0, locked: true) { 260 }
    precondition(sheet.detents.map(\.identifier) == [.large])
    precondition(!sheet.prefersGrabberVisible && !sheet.prefersScrollingExpandsWhenScrolledToEdge)

    let tall = PresentationDetents([
      ["type": "percent", "value": 100], ["type": "percent", "value": 88]
    ])
    tall.configure(sheet, position: 1, locked: false) { 800 }
    precondition(sheet.detents.map(\.identifier) == [tall.identifier(1), .large])
    precondition(sheet.selectedDetentIdentifier == tall.identifier(1))
    if #available(iOS 26.1, *) {
      precondition(sheet.backgroundEffect == nil && sheet.detents.allSatisfy { $0.backgroundEffect == nil })
    }

    let mixed = PresentationDetents([
      ["type": "fit"], ["type": "percent", "value": 40], ["type": "height", "value": 160]
    ])
    let popover = UIViewController()
    popover.modalPresentationStyle = .popover
    let adapted = popover.popoverPresentationController!.adaptiveSheetPresentationController
    popover.overrideUserInterfaceStyle = .light
    SystemPresentations.styleContent(popover, sheet: adapted, anchored: true)
    if #available(iOS 26.1, *) {
      precondition(popover.popoverPresentationController!.backgroundEffect == nil)
      SystemPresentations.styleContent(popover, sheet: adapted, anchored: false)
      precondition(popover.popoverPresentationController!.backgroundEffect == nil && adapted.backgroundEffect == nil)
    }
    popover.overrideUserInterfaceStyle = .unspecified
    SystemPresentations.styleContent(popover, sheet: adapted, anchored: true)
    if #available(iOS 17, *) {
      precondition(!adapted.traitOverrides.contains(UITraitUserInterfaceStyle.self))
    }
    PresentationDetents([["type": "fit"]]).configure(adapted, position: 0, locked: false) { 36 }
    precondition(!adapted.prefersGrabberVisible && !adapted.prefersEdgeAttachedInCompactHeight)
    var content: CGFloat = 720
    mixed.configure(adapted, position: 2, locked: false) { content }
    precondition(adapted.detents.map(\.identifier) == [mixed.identifier(2), mixed.identifier(1), mixed.identifier(0)])
    precondition(adapted.selectedDetentIdentifier == mixed.identifier(2))
    precondition(mixed.points[0].height(maximum: 600, content: content) == 600)
    content = 275
    precondition(mixed.points[0].height(maximum: 600, content: content) == 275)
    precondition(mixed.points[1].height(maximum: 600, content: content) == 240)
    precondition(mixed.points[2].height(maximum: 600, content: content) == 160)
    print("UIKit medium and large, authored position order, locked positions, fitted and mixed detents, scroll expansion and adaptive popover sheet passed.")
  }
}

import UIKit

@main
struct SheetEscapeTests {
  @MainActor static func main() {
    var requests = 0
    var reportedSizes: [CGSize] = []
    let sheet = PresentationContentController(onSize: { reportedSizes.append($0) }, onDismissRequest: { requests += 1 })
    sheet.loadViewIfNeeded()
    let sheetBackground = sheet.view.backgroundColor
    sheet.prepareBackground(dialog: true, popover: false)
    precondition(sheet.view.backgroundColor == .systemBackground)
    sheet.prepareBackground(dialog: false, popover: true)
    precondition(sheet.view.backgroundColor == .systemBackground)
    sheet.prepareBackground(dialog: false, popover: true, popoverBackground: .systemIndigo)
    precondition(sheet.view.backgroundColor == .systemIndigo, "The compact popover must fill the area below the safe-area body")
    sheet.prepareBackground(dialog: false, popover: true)
    precondition(sheet.view.backgroundColor == .systemBackground, "Removing a popover fill must restore the system surface")
    sheet.prepareBackground(dialog: false, popover: false)
    precondition(sheet.view.backgroundColor == sheetBackground)
    let fullWindow = CGSize(width: 1024, height: 1366)
    let reducedSheet = CGSize(width: 936, height: 489)
    for size in [fullWindow, reducedSheet] {
      sheet.view.frame = CGRect(origin: .zero, size: size)
      sheet.view.setNeedsLayout()
      sheet.view.layoutIfNeeded()
      sheet.viewDidLayoutSubviews()
      precondition(sheet.body.bounds.width == size.width)
      precondition(sheet.body.bounds.height > 0 && sheet.body.bounds.height <= size.height)
      precondition(reportedSizes.last == sheet.body.bounds.size, "Fabric must receive each actual bounded viewport")
    }
    precondition(sheet.body.superview === sheet.view, "The Fabric viewport must be constrained directly to the reduced sheet, including during the controller layout callback")
    let child = UIButton(type: .system)
    sheet.body.addSubview(child)
    func hiddenInHierarchy(_ view: UIView) -> Bool {
      var ancestor: UIView? = view
      while let current = ancestor {
        if current.accessibilityElementsHidden { return true }
        ancestor = current.superview
      }
      return false
    }
    sheet.beginAppearanceTransition(true, animated: true)
    precondition(hiddenInHierarchy(child), "Opening sheet controls must wait for their painted position")
    sheet.endAppearanceTransition()
    precondition(!hiddenInHierarchy(child), "A presented sheet must expose its controls")
    sheet.beginAppearanceTransition(false, animated: true)
    sheet.endAppearanceTransition()
    sheet.body.accessibilityElementsHidden = true
    sheet.beginAppearanceTransition(true, animated: true)
    sheet.beginAppearanceTransition(false, animated: true)
    sheet.endAppearanceTransition()
    precondition(sheet.body.accessibilityElementsHidden, "An interrupted presentation must preserve an explicitly hidden subtree")
    sheet.body.accessibilityElementsHidden = false
    precondition(!hiddenInHierarchy(child), "An interrupted appearance must release its temporary visibility hold")
    sheet.beginAppearanceTransition(true, animated: true)
    precondition(hiddenInHierarchy(child), "A second presentation must wait for its own transition")
    sheet.endAppearanceTransition()
    precondition(!hiddenInHierarchy(child), "A later completed presentation must expose the subtree")
    precondition(sheet.canBecomeFirstResponder, "A presented sheet must be reachable from the hardware responder chain")
    let escape = sheet.keyCommands!.first { $0.input == UIKeyCommand.inputEscape && $0.modifierFlags.isEmpty }!
    _ = sheet.perform(escape.action, with: escape)
    precondition(requests == 1 && !escape.wantsPriorityOverSystemBehavior)
    precondition(class_getInstanceMethod(UIApplication.self, escape.action!) == nil)
    sheet.isModalInPresentation = true
    precondition(sheet.keyCommands?.contains { $0.action == escape.action } != true)
    _ = sheet.perform(escape.action, with: escape)
    precondition(requests == 1)
    print("The 1024 × 1366 initial viewport reduced to 936 × 489 and reported the live body bounds.")
    print("The opening sheet waits for UIKit, unwinds interrupted transitions and preserves explicitly hidden content.")
    print("Bare Escape asks the presented sheet to close once and respects its dismissal lock.")
  }
}

import UIKit
import LinkPresentation

private final class DismissalObserver: NSObject, UIPopoverPresentationControllerDelegate {}

@main
struct SystemPresentationTests {
  @MainActor
  static func main() throws {
    // A keep-mounted dialog starts closed. A queued nested open can be
    // cancelled before the parent finishes its transition.
    var phase = ContentPresentationPhase.hidden
    precondition(phase.reconcileDialog(open: false, awaitingResponse: false) == .none)
    phase.requestDialog()
    precondition(phase.reconcileDialog(open: true, awaitingResponse: false) == .none)
    precondition(phase.reconcileDialog(open: false, awaitingResponse: false) == .cancelledOpen)
    precondition(phase == .hidden)
    precondition(phase.reconcileDialog(open: false, awaitingResponse: false) == .none)
    phase.requestDialog()
    precondition(phase.reconcileDialog(open: false, awaitingResponse: false) == .cancelledOpen)
    phase = .presented
    precondition(phase.removed(dialogStillOpen: true) == .none)
    precondition(phase.reconcileDialog(open: true, awaitingResponse: true) == .none)
    precondition(phase == .awaitingDialogOwner)
    // Declined swipe. Reopen without sending VoiceOver to the presenter.
    precondition(phase.reconcileDialog(open: true, awaitingResponse: false) == .none)
    precondition(phase == .pendingDialog)
    phase = .presented
    precondition(phase.removed(dialogStillOpen: true) == .none)
    precondition(phase.reconcileDialog(open: false, awaitingResponse: false) == .restoreFocus)
    precondition(phase.reconcileDialog(open: false, awaitingResponse: false) == .none)
    phase = .dismissing
    precondition(phase.removed(dialogStillOpen: false) == .restoreFocus)
    precondition(phase == .hidden)

    // The owner can unmount with open=true either before the dismissal
    // finishes or after UIKit sends its interactive callback.
    phase = .dismissing
    precondition(phase.removed(dialogStillOpen: true, attached: false) == .restoreFocus)
    precondition(phase == .hidden)
    phase = .presented
    precondition(phase.removed(dialogStillOpen: true, attached: true) == .none)
    precondition(phase.reconcileDialog(open: true, awaitingResponse: true, attached: false) == .restoreFocus)
    precondition(phase.reconcileDialog(open: true, awaitingResponse: true, attached: false) == .none)
    precondition(phase == .hidden)

    for width in [UIUserInterfaceSizeClass.compact, .regular] {
      let dialog = UIViewController()
      dialog.modalPresentationStyle = SystemPresentations.sheetStyle(prefersFormSheet: true, width: width)
      precondition(dialog.modalPresentationStyle == (width == .regular ? .formSheet : .pageSheet))
      guard let sheet = dialog.sheetPresentationController else {
        preconditionFailure("A native dialog must use UIKit sheet presentation")
      }
      let fit = PresentationDetents([["type": "fit"]])
      fit.configure(sheet, position: 0, locked: false) { 160 }
      precondition(sheet.detents.count == 1 && sheet.selectedDetentIdentifier == fit.identifier(0))
      precondition(!sheet.prefersGrabberVisible)
      precondition(SystemPresentations.sheetStyle(prefersFormSheet: false, width: width) == .pageSheet)
    }
    let request: [String: Any] = [
      "title": "Record payment",
      "actions": [["id": "approve", "title": "Pay", "role": "destructive", "disabled": true],
                  ["id": "leave", "title": "Cancel", "role": "cancel"]],
      "fields": [["id": "pin", "value": "1234", "secure": true, "placeholder": "PIN"]]
    ]
    let alert = try SystemPresentations.dialog(request, style: .alert) { _, _ in }
    precondition(alert.preferredStyle == .alert && alert.actions.count == 2)
    precondition(alert.actions[0].style == .destructive && !alert.actions[0].isEnabled)
    precondition(alert.actions[1].style == .cancel && alert.actions[1].accessibilityIdentifier == "leave")
    let field = alert.textFields!.first!
    precondition(field.isSecureTextEntry && field.text == "1234" && field.accessibilityLabel == "PIN")
    field.text = "5678"
    precondition(SystemPresentations.values(in: alert) == ["pin": "5678"])
    let sheet = try SystemPresentations.dialog(request, style: .actionSheet) { _, _ in }
    precondition(sheet.preferredStyle == .actionSheet && sheet.textFields?.isEmpty != false)

    let renderer = UIGraphicsImageRenderer(size: CGSize(width: 2, height: 2))
    let image = renderer.image { context in UIColor.red.setFill(); context.fill(CGRect(x: 0, y: 0, width: 2, height: 2)) }
    let imageURI = "data:image/png;base64," + image.pngData()!.base64EncodedString()
    let shareRequest: [String: Any] = [
      "items": [["type": "text", "value": "Copper"],
                ["type": "url", "value": "outing://detail/venues-0"],
                ["type": "image", "value": imageURI]],
      "excludedActivityTypes": [UIActivity.ActivityType.print.rawValue]
    ]
    let items = try SystemPresentations.activityItems(shareRequest)
    precondition(items.count == 3 && items[0] as? String == "Copper")
    precondition((items[1] as? URL)?.scheme == "outing" && items[2] is UIImage)
    precondition((try? SystemPresentations.activityItems(["items": [["type": "image", "value": "missing"]]])) == nil)
    let share = try SystemPresentations.share(shareRequest)
    precondition(share.excludedActivityTypes == [.print])
    let titled = try SystemPresentations.activityItems(["title": "A trip", "items": [
      ["type": "text", "value": "Meet at the station"],
      ["type": "image", "value": imageURI],
      ["type": "url", "value": "outing://detail/venues-0"]
    ]])
    let item = titled[0] as! UIActivityItemSource
    let photo = titled[1] as! UIActivityItemSource
    let url = titled[2] as! UIActivityItemSource
    let preview = #selector(UIActivityItemSource.activityViewControllerLinkMetadata(_:))
    precondition(!item.responds(to: preview) && !photo.responds(to: preview))
    precondition(item.activityViewControllerPlaceholderItem(share) as? String == "Meet at the station")
    precondition(photo.activityViewControllerPlaceholderItem(share) is UIImage)
    precondition(url.responds(to: preview) && url.activityViewControllerLinkMetadata?(share)?.title == "A trip")
    precondition(item.activityViewController?(share, subjectForActivityType: .mail) == "A trip")
    let textRequest: [String: Any] = [
      "title": "Share itinerary", "iosSubject": "",
      "items": [["type": "text", "value": "Meet at the station"]]
    ]
    let plain = try SystemPresentations.activityItems(textRequest)
    let shareSheet = try SystemPresentations.share(textRequest)
    precondition(plain.first as? String == "Meet at the station" && shareSheet.title == "Share itinerary")
    var mailRequest = textRequest
    mailRequest["iosSubject"] = "Travel plans"
    let mail = try SystemPresentations.activityItems(mailRequest)[0] as! UIActivityItemSource
    precondition(mail.activityViewController?(shareSheet, subjectForActivityType: .mail) == "Travel plans")
    precondition(item.activityViewControllerLinkMetadata?(share) == nil)
    precondition(item.activityViewController(share, itemForActivityType: .copyToPasteboard) as? String == "Meet at the station")
    let previewImage = UIGraphicsImageRenderer(size: CGSize(width: 16, height: 12)).pngData { context in
      UIColor.systemPurple.setFill()
      context.fill(CGRect(x: 0, y: 0, width: 16, height: 12))
    }
    let link = "outing://detail/movies-0"
    let rich = try SystemPresentations.activityItems(["items": [
      ["type": "url", "value": link, "preview": [
        "title": "The Last Lantern", "imageURL": "data:image/png;base64," + previewImage.base64EncodedString()
      ]]
    ]])
    let source = rich[0] as! UIActivityItemSource
    let metadata = source.activityViewControllerLinkMetadata?(share)
    precondition(metadata?.title == "The Last Lantern" && metadata?.imageProvider != nil)
    precondition(metadata?.originalURL?.absoluteString == link)
    precondition((source.activityViewController(share, itemForActivityType: .copyToPasteboard) as? URL)?.absoluteString == link)

    let host = UIView(frame: CGRect(x: 0, y: 0, width: 768, height: 1024))
    let viewport = UIView()
    host.addSubview(viewport)
    let keyboard = UILayoutGuide()
    host.addLayoutGuide(keyboard)
    let keyboardY = keyboard.topAnchor.constraint(equalTo: host.bottomAnchor)
    keyboardY.isActive = true
    let grabber = SystemPresentations.constrainBody(viewport, in: host, keyboardTop: keyboard.topAnchor)
    grabber.constant = 20
    host.layoutIfNeeded()
    precondition(viewport.frame == CGRect(x: 0, y: 20, width: 768, height: 1004))
    keyboardY.constant = -310
    host.setNeedsLayout()
    host.layoutIfNeeded()
    precondition(viewport.frame.maxY == 714 && viewport.frame.minY == 20, "Viewport \(viewport.frame), keyboard \(keyboard.layoutFrame), host \(host.frame)")
    keyboardY.constant = 0
    host.setNeedsLayout()
    host.layoutIfNeeded()
    precondition(viewport.frame.maxY == 1024)

    let anchor = UIButton(frame: CGRect(x: 40, y: 105, width: 80, height: 46))
    anchor.accessibilityIdentifier = "card-share"
    host.addSubview(anchor)
    let dismissal = DismissalObserver()
    SystemPresentations.prepare(alert, anchorID: nil, host: host, dismissal: dismissal)
    precondition(alert.presentationController?.delegate !== dismissal)
    for controller in [share as UIViewController, sheet as UIViewController] {
      controller.modalPresentationStyle = .popover
      let popover = controller.popoverPresentationController!
      SystemPresentations.prepare(controller, anchorID: "card-share", host: host, dismissal: dismissal)
      precondition((popover.delegate === dismissal) == (controller === sheet))
      precondition(popover.sourceView === anchor && popover.sourceRect == anchor.bounds)
      SystemPresentations.anchor(popover, to: "recycled-row", in: host)
      precondition(popover.sourceView === host && popover.sourceRect.midX.rounded(.down) == host.bounds.midX)
    }
    print("UIKit alert fields, action roles, activity items, exclusions and the share and action sheet sources passed.")
  }
}

import ExpoModulesCore
import UIKit

private final class LocalCard {
  let value: String
  weak var source: UIView?
  init(_ value: String, source: UIView) { self.value = value; self.source = source }
}

final class CardInteractionView: ExpoView, UIDragInteractionDelegate, UIDropInteractionDelegate {
  let onTransfer = EventDispatcher()
  let onDragState = EventDispatcher()
  var value: String? { didSet { drag.isEnabled = value?.isEmpty == false } }
  var acceptsDrop = false
  private lazy var drag = UIDragInteraction(delegate: self)

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    drag.isEnabled = false
    addInteraction(drag)
    addInteraction(UIDropInteraction(delegate: self))
  }

  func dragInteraction(_ interaction: UIDragInteraction, itemsForBeginning session: UIDragSession) -> [UIDragItem] {
    guard let value, !value.isEmpty,
          InteractionPreview.canLiftCard(self, at: session.location(in: self)) else { return [] }
    let provider = NSItemProvider()
    // Keep opaque application identifiers local to the originating process.
    provider.registerDataRepresentation(forTypeIdentifier: "ui.thestral.card", visibility: .ownProcess) { complete in
      complete(Data(value.utf8), nil)
      return nil
    }
    let item = UIDragItem(itemProvider: provider)
    item.localObject = LocalCard(value, source: self)
    return [item]
  }

  override func gestureRecognizerShouldBegin(_ recognizer: UIGestureRecognizer) -> Bool {
    // Decline the card's lift before it can cancel tracking on a nested button.
    if recognizer.view === self, !InteractionPreview.canLiftCard(self, at: recognizer.location(in: self)) {
      return false
    }
    return super.gestureRecognizerShouldBegin(recognizer)
  }

  func dragInteraction(_ interaction: UIDragInteraction, sessionIsRestrictedToDraggingApplication session: UIDragSession) -> Bool { true }
  func dragInteraction(_ interaction: UIDragInteraction, sessionWillBegin session: UIDragSession) { onDragState(["dragging": true]) }
  func dragInteraction(_ interaction: UIDragInteraction, session: UIDragSession, didEndWith operation: UIDropOperation) { onDragState(["dragging": false]) }

  func dropInteraction(_ interaction: UIDropInteraction, canHandle session: UIDropSession) -> Bool {
    acceptsDrop && session.localDragSession != nil && !session.items.isEmpty && session.items.allSatisfy {
      guard let source = ($0.localObject as? LocalCard)?.source else { return false }
      return source !== self
    }
  }

  func dropInteraction(_ interaction: UIDropInteraction, sessionDidUpdate session: UIDropSession) -> UIDropProposal {
    UIDropProposal(operation: dropInteraction(interaction, canHandle: session) ? .move : .forbidden)
  }

  func dropInteraction(_ interaction: UIDropInteraction, performDrop session: UIDropSession) {
    guard dropInteraction(interaction, canHandle: session) else { return }
    for item in session.items {
      if let card = item.localObject as? LocalCard { onTransfer(["value": card.value]) }
    }
  }
}

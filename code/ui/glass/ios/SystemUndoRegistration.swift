import Foundation

/// The window's undo manager is shared by UIKit shake, three-finger editing and the Edit menu.
final class SystemUndoRegistration {
  weak var manager: UndoManager?
  private let replay: (Int, Bool) -> Void

  init(manager: UndoManager, replay: @escaping (Int, Bool) -> Void) {
    self.manager = manager
    self.replay = replay
  }

  func register(id: Int, title: String, redo: Bool = false) {
    manager?.registerUndo(withTarget: self) { target in
      target.register(id: id, title: title, redo: !redo)
      target.replay(id, redo)
    }
    manager?.setActionName(title)
  }

  func clear() { manager?.removeAllActions(withTarget: self) }
}

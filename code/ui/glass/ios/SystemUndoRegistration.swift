import Foundation

/// The responder chain uses the window's history. A programmatic request must
/// never undo an unrelated editor or another React owner's current transaction.
final class SystemUndoRegistration {
  private final class Entry {
    let id: Int
    let title: String
    init(_ id: Int, _ title: String) { self.id = id; self.title = title }
  }

  private(set) weak var manager: UndoManager?
  private let replay: (Int, Bool) -> Void
  private var past: [Entry] = []
  private var future: [Entry] = []

  init(manager: UndoManager, replay: @escaping (Int, Bool) -> Void) {
    self.manager = manager
    self.replay = replay
  }

  func register(id: Int, title: String) {
    let entry = Entry(id, title)
    past.append(entry)
    future.removeAll()
    install(entry, redo: false)
  }

  private func install(_ entry: Entry, redo: Bool) {
    manager?.registerUndo(withTarget: entry) { [weak self] entry in
      self?.move(entry, redo: redo, system: true)
    }
    manager?.setActionName(entry.title)
  }

  @discardableResult
  func perform(id: Int, redo: Bool) -> Bool {
    guard let entry = redo ? future.last : past.last, entry.id == id, manager != nil else { return false }
    move(entry, redo: redo, system: false)
    return true
  }

  private func move(_ entry: Entry, redo: Bool, system: Bool) {
    guard (redo ? future.last : past.last) === entry else { return }
    if redo { future.removeLast(); past.append(entry) }
    else { past.removeLast(); future.append(entry) }
    // UndoManager can register a redo only while undoing. Manager-driven
    // editing uses that path. Explicit UI actions use the private redo stack.
    if !system { manager?.removeAllActions(withTarget: entry) }
    if system || redo { install(entry, redo: !redo) }
    replay(entry.id, redo)
  }

  func clear() {
    for entry in past + future { manager?.removeAllActions(withTarget: entry) }
    past.removeAll()
    future.removeAll()
  }
}

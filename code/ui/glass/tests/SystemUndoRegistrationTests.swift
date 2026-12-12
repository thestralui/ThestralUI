import UIKit

@main
struct SystemUndoRegistrationTests {
  @MainActor
  static func main() {
    let window = UIWindow(frame: .zero)
    let manager = window.undoManager!
    var events = [String]()
    let owner = SystemUndoRegistration(manager: manager) { id, redo in
      events.append("\(id)-\(redo)")
    }
    manager.groupsByEvent = false
    manager.beginUndoGrouping()
    owner.register(id: 1, title: "Save")
    manager.endUndoGrouping()
    precondition(manager.canUndo && manager.undoActionName == "Save")
    manager.undo()
    precondition(manager.canRedo && !manager.canUndo)
    manager.redo()
    precondition(events == ["1-false", "1-true"])
    manager.undo()
    manager.beginUndoGrouping()
    owner.register(id: 2, title: "Move")
    manager.endUndoGrouping()
    precondition(!manager.canRedo && manager.undoActionName == "Move")
    owner.clear()
    precondition(!manager.canUndo)
    print("The system window undo manager restored and reapplied the saved change, cleared redo on a new edit, and removed its owner's entries.")
  }
}

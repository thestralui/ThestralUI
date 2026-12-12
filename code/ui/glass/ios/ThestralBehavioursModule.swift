import ExpoModulesCore
import UIKit

public final class ThestralBehavioursModule: Module {
  private var registrations: [Int: SystemUndoRegistration] = [:]

  public func definition() -> ModuleDefinition {
    Name("ThestralBehaviours")
    Events("onUndoReplay")
    AsyncFunction("registerUndo") { (owner: Int, id: Int, title: String) in
      guard let manager = self.appContext?.utilities?.currentViewController()?.view.window?.undoManager else { return }
      let registration = self.registrations[owner] ?? SystemUndoRegistration(manager: manager) { [weak self] id, redo in
        self?.sendEvent("onUndoReplay", ["owner": owner, "id": id, "redo": redo])
      }
      self.registrations[owner] = registration
      registration.register(id: id, title: title)
    }.runOnQueue(.main)
    AsyncFunction("performUndo") { (owner: Int, redo: Bool) in
      guard let manager = self.registrations[owner]?.manager else { return }
      if redo && manager.canRedo { manager.redo() }
      if !redo && manager.canUndo { manager.undo() }
    }.runOnQueue(.main)
    AsyncFunction("clearUndo") { (owner: Int) in
      self.registrations.removeValue(forKey: owner)?.clear()
    }.runOnQueue(.main)
    View(CardInteractionView.self) {
      Events("onTransfer", "onDragState")
      Prop("value") { (view, value: String?) in view.value = value }
      Prop("acceptsDrop") { (view, accepts: Bool) in view.acceptsDrop = accepts }
    }
    View(SwipeActionView.self) {
      Events("onActivate", "onOpen")
      Prop("selectable") { (view, value: Bool) in view.selectable = value }
      Prop("rowID") { (view, value: String?) in view.rowID = value }
      Prop("rowLabel") { (view, value: String?) in view.rowLabel = value }
      Prop("title") { (view, value: String?) in view.actionTitle = value ?? "" }
      Prop("systemImage") { (view, value: String?) in view.systemImage = value }
      Prop("destructive") { (view, value: Bool) in view.destructive = value }
    }
    View(CommandScopeView.self) {
      Events("onInvoke")
      Prop("commands") { (view, commands: [[String: Any]]?) in view.setCommands(commands ?? []) }
    }
  }
}

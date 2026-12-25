import ExpoModulesCore
import UIKit

public final class ThestralBehavioursModule: Module {
  private var keyboardTargets: [Int: KeyboardTarget] = [:]
  private var registrations: [Int: SystemUndoRegistration] = [:]

  public func definition() -> ModuleDefinition {
    Name("ThestralBehaviours")
    Events("onUndoReplay", "onKeyboardTarget")
    AsyncFunction("registerKeyboardTarget") { (tag: Int, id: Int, axis: String, observe: Bool) in
      self.keyboardTargets.removeValue(forKey: id)?.removeFromSuperview()
      guard let host = self.appContext?.findView(withTag: tag, ofType: UIView.self) else { return }
      self.keyboardTargets[id] = KeyboardTarget(host: host, tag: tag, binding: id, axis: axis, observe: observe) { [weak self] event in
        self?.sendEvent("onKeyboardTarget", event)
      }
    }.runOnQueue(.main)
    AsyncFunction("releaseKeyboardTarget") { (id: Int) in
      self.keyboardTargets.removeValue(forKey: id)?.removeFromSuperview()
    }.runOnQueue(.main)
    AsyncFunction("focusKeyboardTarget") { (id: Int) in
      self.keyboardTargets[id]?.focusTarget()
    }.runOnQueue(.main)
    AsyncFunction("activeKeyboardWindow") { () -> String? in
      UIWindow.keyboardOwner()?.windowScene?.session.persistentIdentifier
    }.runOnQueue(.main)
    AsyncFunction("keyboardWindow") { (tag: Int) -> [String: Any]? in
      self.appContext?.findView(withTag: tag, ofType: UIView.self)?.window?.keyboardWindowMetrics
    }.runOnQueue(.main)
    AsyncFunction("registerUndo") { (owner: Int, id: Int, title: String) -> Bool in
      guard let manager = self.appContext?.utilities?.currentViewController()?.view.window?.undoManager,
            manager.isUndoRegistrationEnabled else { return false }
      if self.registrations[owner]?.manager !== manager {
        self.registrations.removeValue(forKey: owner)?.clear()
      }
      let registration = self.registrations[owner] ?? SystemUndoRegistration(manager: manager) { [weak self] id, redo in
        self?.sendEvent("onUndoReplay", ["owner": owner, "id": id, "redo": redo])
      }
      self.registrations[owner] = registration
      registration.register(id: id, title: title)
      return true
    }.runOnQueue(.main)
    AsyncFunction("performUndo") { (owner: Int, redo: Bool, id: Int) -> Bool in
      guard let registration = self.registrations[owner],
            registration.manager === self.appContext?.utilities?.currentViewController()?.view.window?.undoManager else { return false }
      return registration.perform(id: id, redo: redo)
    }.runOnQueue(.main)
    OnDestroy {
      DispatchQueue.main.async {
        for registration in self.registrations.values { registration.clear() }
        self.registrations.removeAll()
        for target in self.keyboardTargets.values { target.removeFromSuperview() }
        self.keyboardTargets.removeAll()
      }
    }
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
      Prop("containsFocus") { (view, active: Bool) in view.containsFocus = active }
      Prop("commands") { (view, commands: [[String: Any]]?) in view.setCommands(commands ?? []) }
    }
  }
}

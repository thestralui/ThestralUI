import GameController
import UIKit

final class PointerCapabilities {
  private var observers: [NSObjectProtocol] = []
  private let connected: () -> Bool

  init(connected: @escaping () -> Bool = { !GCMouse.mice().isEmpty }) {
    self.connected = connected
  }

  var snapshot: [String: Bool] {
    ["hover": connected(), "touch": !ProcessInfo.processInfo.isiOSAppOnMac]
  }

  func observe(_ update: @escaping ([String: Bool]) -> Void) {
    stop()
    for name in [Notification.Name.GCMouseDidConnect, .GCMouseDidDisconnect, UIApplication.didBecomeActiveNotification] {
      observers.append(NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
        if let self { update(self.snapshot) }
      })
    }
    update(snapshot)
  }

  func stop() {
    for token in observers { NotificationCenter.default.removeObserver(token) }
    observers.removeAll()
  }

  deinit { stop() }
}

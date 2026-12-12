import Foundation

/// Retains a shortcut's focus request while its destination and UIKit header are attaching.
@MainActor
final class SearchCommandFocus {
  private var command: String?
  private var attempt: DispatchWorkItem?
  private var becameAvailable = false
  private var deadline: TimeInterval = 0

  func request(_ id: String) {
    cancel()
    command = id
    deadline = ProcessInfo.processInfo.systemUptime + 1.5
  }

  func cancel() {
    attempt?.cancel()
    attempt = nil
    command = nil
    becameAvailable = false
  }

  func update(available: Set<String>, focus: @escaping () -> Bool) {
    guard let id = command else { return }
    guard ProcessInfo.processInfo.systemUptime < deadline else { cancel(); return }
    guard available.contains(id) else {
      if becameAvailable { cancel() }
      return
    }
    becameAvailable = true
    guard attempt == nil else { return }
    schedule(id, until: deadline, focus: focus)
  }

  private func schedule(_ id: String, until deadline: TimeInterval, focus: @escaping () -> Bool) {
    let next = DispatchWorkItem { [weak self] in
      guard let self, self.command == id else { return }
      if focus() || ProcessInfo.processInfo.systemUptime >= deadline {
        self.cancel()
      } else {
        self.schedule(id, until: deadline, focus: focus)
      }
    }
    attempt = next
    DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(32), execute: next)
  }
}

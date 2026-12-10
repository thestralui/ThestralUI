import Foundation

@main
struct SearchCommandFocusTests {
  @MainActor static func main() {
    let request = SearchCommandFocus()
    var focusCount = 0
    var attached = false
    let focus = {
      guard attached else { return false }
      focusCount += 1
      return true
    }
    request.request("find")
    request.update(available: [], focus: focus)
    RunLoop.main.run(until: Date().addingTimeInterval(0.05))
    precondition(focusCount == 0)
    request.update(available: ["find"], focus: focus)
    RunLoop.main.run(until: Date().addingTimeInterval(0.08))
    attached = true
    RunLoop.main.run(until: Date().addingTimeInterval(0.12))
    precondition(focusCount == 1)
    request.update(available: ["find"], focus: focus)
    RunLoop.main.run(until: Date().addingTimeInterval(0.05))
    precondition(focusCount == 1)
    request.request("find")
    request.update(available: ["find"], focus: focus)
    request.update(available: [], focus: focus)
    RunLoop.main.run(until: Date().addingTimeInterval(0.08))
    precondition(focusCount == 1)
    print("One shortcut focuses a retained search field after its header attaches. Leaving the destination cancels pending focus.")
  }
}

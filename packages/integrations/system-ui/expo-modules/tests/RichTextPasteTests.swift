import UIKit

// Mirror the input's custom paste: handler. Calling it would parse HTML and
// start image requests before JavaScript received the change.
private class PasteProbe: UITextView {
  var parsedHTML = false
  override func paste(_ sender: Any?) { parsedHTML = true }
}

@main
struct RichTextPasteTests {
  @MainActor static func main() {
    let host = RichTextView(appContext: nil)
    let board = UIPasteboard.withUniqueName()
    defer { UIPasteboard.remove(withName: board.name) }
    host.pasteboard = board
    host.editable = true
    let html = """
      <html><p style="background:url(https://invalid.example/track)">
      <img src="https://invalid.example/track" onerror="alert(1)">
      <a href="javascript:alert(1)">bad</a><script>alert(1)</script></p></html>
      """
    let plain = "ملاحظة <b>literal</b>"
    board.items = [["public.utf8-plain-text": plain, "public.html": Data(html.utf8)]]
    let child = UIView()
    let editor = PasteProbe()
    child.addSubview(editor)
    host.mountChildComponentView(child, index: 0)
    let paste = NSSelectorFromString("paste:")
    for action in [paste, NSSelectorFromString("pasteAndMatchStyle:")] {
      editor.text = "before x after"
      editor.selectedRange = NSRange(location: 7, length: 1)
      _ = editor.perform(action, with: nil)
      precondition(editor.text == "before \(plain) after" && !editor.parsedHTML)
      precondition(editor.textStorage.attribute(.link, at: 7, effectiveRange: nil) == nil)
      precondition(board.data(forPasteboardType: "public.html") == Data(html.utf8))
    }
    host.editable = false
    _ = editor.perform(paste, with: nil)
    precondition(editor.text == "before \(plain) after" && !editor.parsedHTML)

    // A sibling and a recycled editor must keep their original responder.
    let sibling = PasteProbe()
    _ = sibling.perform(paste, with: nil)
    precondition(sibling.parsedHTML)
    host.unmountChildComponentView(child, index: 0)
    _ = editor.perform(paste, with: nil)
    precondition(editor.parsedHTML)
  }
}

import UIKit

// Use React Native's key names for the UIKit responders that own focus.
func inputHardwareKey(_ input: String, modifiers: UIKeyModifierFlags) -> [String: Any]? {
  guard !input.isEmpty else { return nil }
  let key: String
  switch input {
  case UIKeyCommand.inputLeftArrow: key = "ArrowLeft"
  case UIKeyCommand.inputRightArrow: key = "ArrowRight"
  case UIKeyCommand.inputUpArrow: key = "ArrowUp"
  case UIKeyCommand.inputDownArrow: key = "ArrowDown"
  case UIKeyCommand.inputHome: key = "Home"
  case UIKeyCommand.inputEnd: key = "End"
  case UIKeyCommand.inputEscape: key = "Escape"
  case "\r", "\n": key = "Enter"
  case "\t": key = "Tab"
  case "\u{8}", "\u{7f}": key = "Backspace"
  default: key = input
  }
  let code: String
  switch key {
  case " ": code = "Space"
  case "a"..."z" where key.count == 1, "A"..."Z" where key.count == 1: code = "Key" + key.uppercased()
  case "0"..."9" where key.count == 1: code = "Digit" + key
  default: code = key
  }
  return ["key": key, "code": code, "shiftKey": modifiers.contains(.shift),
          "ctrlKey": modifiers.contains(.control), "altKey": modifiers.contains(.alternate),
          "metaKey": modifiers.contains(.command)]
}

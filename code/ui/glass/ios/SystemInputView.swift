import ExpoModulesCore
import UIKit

final class SystemInputView: ExpoView {
  let input = SystemInputContent()
  let onInputKeyDown = EventDispatcher()
  let onInputSlide = EventDispatcher()
  let onInputChange = EventDispatcher()
  let onInputSize = EventDispatcher()
  let onInputFocus = EventDispatcher()
  let onInputBlur = EventDispatcher()
  let onInputSelection = EventDispatcher()
  let onInputEdit = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isAccessibilityElement = false
    input.isAccessibilityElement = false
    input.keyDown = { [weak self] event in self?.onInputKeyDown(event) }
    input.slide = { [weak self] event in self?.onInputSlide(event) }
    input.changed = { [weak self] value in
      guard let self else { return }
      self.onInputChange(self.input.changeEvent(value))
    }
    input.editorEvent = { [weak self] event in self?.onInputEdit(event) }
    input.focusChanged = { [weak self] binding, focused in
      if focused { self?.onInputFocus(["stepContext": binding]) }
      else { self?.onInputBlur(["stepContext": binding]) }
    }
    input.selectionChanged = { [weak self] binding, start, end in
      self?.onInputSelection(["stepContext": binding, "selection": ["start": start, "end": end]])
    }
    input.measured = { [weak self] size in self?.onInputSize(["width": size.width, "height": size.height]) }
    addSubview(input)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    input.frame = bounds
  }
}

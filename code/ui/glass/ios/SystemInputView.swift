import ExpoModulesCore
import UIKit

final class SystemInputView: ExpoView {
  let input = SystemInputContent()
  let onInputChange = EventDispatcher()
  let onInputSize = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isAccessibilityElement = false
    input.isAccessibilityElement = false
    input.changed = { [weak self] value in
      guard let self else { return }
      self.onInputChange(self.input.changeEvent(value))
    }
    input.measured = { [weak self] size in self?.onInputSize(["width": size.width, "height": size.height]) }
    addSubview(input)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    input.frame = bounds
  }
}

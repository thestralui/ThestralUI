import ExpoModulesCore
import UIKit

public final class ThestralComponentsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ThestralComponents")
    Function("hasSymbol") { (symbol: String) in UIImage(systemName: symbol) != nil }

    View(SystemProgressView.self) {
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
      Prop("tint") { (view, color: UIColor?) in view.content.indicatorTint = color }
      Prop("track") { (view, color: UIColor?) in view.content.bar.trackTintColor = color }
    }
    View(SystemDisclosureView.self) {
      Events("onActivate", "onInputSize")
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
    }
    View(SystemListItemView.self) {
      Events("onActivate", "onInputSize")
      Prop("configuration") { (view, config: [String: Any]) in view.content.apply(config) }
    }
  }
}

final class SystemProgressView: ExpoView {
  let content = SystemProgressContent()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

final class SystemDisclosureView: ExpoView {
  let content = SystemDisclosureContent()
  let onActivate = EventDispatcher()
  let onInputSize = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    content.activate = { [weak self] in self?.onActivate() }
    content.measured = { [weak self] height in self?.onInputSize(["height": height]) }
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

final class SystemListItemView: ExpoView {
  let content = SystemListItemContent()
  let onActivate = EventDispatcher()
  let onInputSize = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    content.activate = { [weak self] in self?.onActivate() }
    content.measured = { [weak self] height in self?.onInputSize(["height": height]) }
    addSubview(content)
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    content.frame = bounds
  }
}

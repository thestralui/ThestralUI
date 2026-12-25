import ExpoModulesCore
import UIKit

public final class ThestralAppearanceModule: Module {
  private var observers: [NSObjectProtocol] = []

  deinit { stopObservingSettings() }

  public func definition() -> ModuleDefinition {
    Name("ThestralAppearance")
    Events("settingsChanged")
    AsyncFunction("copy") { (text: String) in UIPasteboard.general.string = text }.runOnQueue(.main)
    AsyncFunction("getSettings") { settings() }.runOnQueue(.main)
    AsyncFunction("feedback") { (kind: String) in
      let style: UIImpactFeedbackGenerator.FeedbackStyle
      switch kind {
      case "selection": UISelectionFeedbackGenerator().selectionChanged(); return
      case "success": UINotificationFeedbackGenerator().notificationOccurred(.success); return
      case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning); return
      case "error": UINotificationFeedbackGenerator().notificationOccurred(.error); return
      case "light": style = .light
      case "medium": style = .medium
      case "heavy": style = .heavy
      default: return
      }
      UIImpactFeedbackGenerator(style: style).impactOccurred()
    }.runOnQueue(.main)
    OnStartObserving {
      DispatchQueue.main.async { [weak self] in self?.observe() }
    }
    OnStopObserving {
      DispatchQueue.main.async { [weak self] in self?.stopObservingSettings() }
    }
    OnDestroy {
      DispatchQueue.main.async { [weak self] in self?.stopObservingSettings() }
    }
    View(SystemSymbolView.self) {
      Prop("symbolName") { (view, name: String?) in view.symbol.name = name }
      Prop("fitToFrame") { (view, value: Bool?) in view.fitToFrame = value ?? false }
      Prop("pointSize") { (view, size: CGFloat?) in view.size = size }
      Prop("ink") { (view, ink: UIColor?) in view.imageView.tintColor = ink ?? .label }
      Prop("weight") { (view, value: String?) in
        switch value {
        case "medium": view.weight = .medium
        case "semibold": view.weight = .semibold
        case "bold": view.weight = .bold
        default: view.weight = .regular
        }
      }
      Prop("effect") { (view, value: String?) in view.effect = value }
      Prop("trigger") { (view, value: String?) in view.symbol.trigger = value }
      OnViewDidUpdateProps { (view: SystemSymbolView) in view.update() }
    }
  }

  private func settings() -> [String: Bool] {
    ["boldText": UIAccessibility.isBoldTextEnabled, "buttonShapes": UIAccessibility.buttonShapesEnabled,
     "reduceMotion": UIAccessibility.isReduceMotionEnabled, "reduceTransparency": UIAccessibility.isReduceTransparencyEnabled,
     "increaseContrast": UIAccessibility.isDarkerSystemColorsEnabled, "differentiateWithoutColor": UIAccessibility.shouldDifferentiateWithoutColor,
     "onOffLabels": UIAccessibility.isOnOffSwitchLabelsEnabled, "preferCrossFade": UIAccessibility.prefersCrossFadeTransitions]
  }

  private func observe() {
    stopObservingSettings()
    let notices = [
      UIAccessibility.boldTextStatusDidChangeNotification, UIAccessibility.buttonShapesEnabledStatusDidChangeNotification,
      UIAccessibility.reduceMotionStatusDidChangeNotification, UIAccessibility.reduceTransparencyStatusDidChangeNotification,
      UIAccessibility.darkerSystemColorsStatusDidChangeNotification, UIAccessibility.differentiateWithoutColorDidChangeNotification,
      UIAccessibility.onOffSwitchLabelsDidChangeNotification, UIAccessibility.prefersCrossFadeTransitionsStatusDidChange,
      UIApplication.didBecomeActiveNotification
    ]
    for notice in notices {
      observers.append(NotificationCenter.default.addObserver(forName: notice, object: nil, queue: .main) { [weak self] _ in
        guard let self else { return }
        self.sendEvent("settingsChanged", self.settings())
      })
    }
    sendEvent("settingsChanged", settings())
  }

  private func stopObservingSettings() {
    for observer in observers { NotificationCenter.default.removeObserver(observer) }
    observers.removeAll()
  }
}

final class SystemSymbolView: ExpoView {
  let imageView = UIImageView()
  var symbol = SymbolState()
  var fitToFrame = false
  var size: CGFloat?
  var weight: UIImage.SymbolWeight = .regular
  var effect: String?
  private var previous: SymbolState?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isUserInteractionEnabled = false
    accessibilityElementsHidden = true
    imageView.contentMode = .center
    imageView.tintColor = .label
    imageView.constrainSymbol(to: self)
  }

  func update() {
    let font = UIFont.preferredFont(forTextStyle: .body, compatibleWith: traitCollection)
    let points = size.map { UIFontMetrics(forTextStyle: .body).scaledValue(for: $0, compatibleWith: traitCollection) }
    let config = UIImage.SymbolConfiguration(pointSize: points ?? font.pointSize, weight: weight)
    let image = symbol.image(configuration: config, fitToFrame: fitToFrame)
    if let image {
      // An explicit square is an authored image frame. With no supplied size,
      // preserve the symbol's natural aspect and let it follow Dynamic Type.
      imageView.contentMode = points == nil ? .center : .scaleAspectFit
      let side = points ?? max(image.size.width, image.size.height)
      setViewSize(CGSize(width: side, height: side))
    }
    let transition = symbol.change(from: previous, effect: effect, reduceMotion: UIAccessibility.isReduceMotionEnabled,
                                   crossFade: UIAccessibility.prefersCrossFadeTransitions)
    previous = symbol
    if #available(iOS 17.0, *), transition == "replace" {
      imageView.playSymbolChange(transition, image: image)
    } else {
      imageView.image = image
      if #available(iOS 17.0, *) { imageView.playSymbolChange(transition, image: image) }
    }
  }

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    if previous?.preferredContentSizeCategory != traitCollection.preferredContentSizeCategory { update() }
  }

}

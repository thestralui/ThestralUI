import ExpoModulesCore
import React
import UIKit

public final class ThestralPresentationModule: Module {
  private var active: PresentationSession?

  public func definition() -> ModuleDefinition {
    Name("ThestralPresentation")
    Constant("contentAvailable") { true }
    View(PresentationContentView.self) {
      Events("onViewport", "onSelectedPosition", "onRemoved")
      Prop("kind") { (view, kind: String?) in view.isPopover = kind == "popover" }
      Prop("open") { (view, open: Bool) in view.wantsOpen = open }
      Prop("revision") { (view, _: Int) in view.awaitingResponse = false }
      Prop("appearance") { (view, scheme: String?) in
        view.content.overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
      }
      Prop("snapPoints") { (view, points: [[String: Any]]?) in
        view.points = PresentationDetents(points ?? [])
      }
      Prop("position") { (view, value: Int) in view.position = value }
      Prop("dismissible") { (view, value: Bool) in view.dismissible = value }
      Prop("disableDrag") { (view, value: Bool) in view.locked = value }
      Prop("anchorID") { (view, id: String?) in view.anchorID = id }
      Prop("anchorTag") { (view, tag: Int?) in view.anchorTag = tag }
      Prop("anchorRect") { (view, rect: CGRect?) in view.anchorRect = rect }
      Prop("fitHeight") { (view, height: CGFloat?) in view.fitHeight = height ?? .zero }
      OnViewDidUpdateProps { view in view.scheduleUpdate() }
    }
    AsyncFunction("share") { (request: [String: Any], promise: Promise) in
      self.start("share", request: request, promise: promise)
    }.runOnQueue(.main)
    AsyncFunction("alert") { (request: [String: Any], promise: Promise) in
      self.start("alert", request: request, promise: promise)
    }.runOnQueue(.main)
    AsyncFunction("actionSheet") { (request: [String: Any], promise: Promise) in
      self.start("actionSheet", request: request, promise: promise)
    }.runOnQueue(.main)
    OnDestroy {
      DispatchQueue.main.async {
        self.active?.close()
      }
    }
  }

  private func start(_ kind: String, request: [String: Any], promise: Promise) {
    MainActor.assumeIsolated {
      guard active == nil, let root = Utilities.keyWindow()?.rootViewController else {
        promise.reject("ERR_PRESENTATION_UNAVAILABLE", "Another presentation is active or the application window is unavailable.")
        return
      }
      let session = PresentationSession(kind: kind, promise: promise) { [weak self] in self?.active = nil }
      active = session
      do {
        try session.configure(request)
        session.show(from: root, anchor: request["anchorID"] as? String)
      } catch {
        session.fail(error)
      }
    }
  }
}

@MainActor
private final class PresentationSession: NSObject, UIPopoverPresentationControllerDelegate {
  let kind: String
  var promise: Promise?
  let releaseSession: () -> Void
  var controller: UIViewController?

  init(kind: String, promise: Promise, releaseSession: @escaping () -> Void) {
    self.kind = kind
    self.promise = promise
    self.releaseSession = releaseSession
  }

  func configure(_ request: [String: Any]) throws {
    if kind == "share" {
      let share = try SystemPresentations.share(request)
      share.completionWithItemsHandler = { [weak self] activity, completed, _, error in
        if let error { self?.fail(error) }
        else { self?.finish(["completed": completed, "activityType": activity?.rawValue as Any? ?? NSNull()]) }
      }
      controller = share
    } else {
      controller = try SystemPresentations.dialog(request, style: kind == "alert" ? .alert : .actionSheet) { [weak self] id, values in
        self?.finish(["action": id, "values": values])
      }
    }
  }

  func show(from root: UIViewController, anchor: String?) {
    guard promise != nil, let controller else { return }
    var host = root
    while let presented = host.presentedViewController {
      if let transition = presented.transitionCoordinator,
         presented.isBeingPresented || presented.isBeingDismissed {
        if transition.animate(alongsideTransition: nil, completion: { [weak self] _ in
          DispatchQueue.main.async { self?.show(from: root, anchor: anchor) }
        }) { return }
      }
      if presented.isBeingDismissed { break }
      host = presented
    }
    guard host.viewIfLoaded?.window != nil else {
      fail(PresentationFailure("The presentation source left the window."))
      return
    }
    SystemPresentations.prepare(controller, anchorID: anchor, host: host.view, dismissal: self)
    host.present(controller, animated: true)
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { cancel() }

  private func cancel() {
    if kind == "share" { finish(["completed": false, "activityType": NSNull()]) }
    else { finish(["action": NSNull(), "values": SystemPresentations.values(in: controller as? UIAlertController)]) }
  }

  func close() {
    controller?.dismiss(animated: false)
    cancel()
  }

  private func finish(_ result: [String: Any]) {
    guard let promise else { return }
    self.promise = nil
    releaseSession()
    promise.resolve(result)
  }

  func fail(_ error: Error) {
    guard let promise else { return }
    self.promise = nil
    releaseSession()
    promise.reject(error)
  }
}

/// Fabric retains the React tree in place while UIKit hosts its single native child.
final class PresentationContentView: ExpoView, UIPopoverPresentationControllerDelegate, UISheetPresentationControllerDelegate {
  let onViewport = EventDispatcher()
  let onSelectedPosition = EventDispatcher()
  let onRemoved = EventDispatcher()

  fileprivate lazy var content: PresentationContentController = PresentationContentController(onSize: { [weak self] size in
    self?.onViewport(["width": size.width, "height": size.height])
  }, onDismissRequest: { [weak self] in
    self?.dismissAfterEscape()
  })

  private func dismissAfterEscape() {
    guard phase == .presented, dismissible else { return }
    phase = .dismissing
    content.dismiss(animated: true) { [self] in finished(interactive: true) }
  }
  var isPopover = false
  var wantsOpen = false
  var awaitingResponse = false
  var position = 0
  var points = PresentationDetents([])
  var fitHeight: CGFloat = .zero
  var locked = false
  var dismissible = true
  var anchorID: String?
  var anchorTag: Int?
  var anchorRect: CGRect?

  private enum Phase { case hidden, presenting, presented, dismissing }
  private var phase = Phase.hidden
  private var scheduled = false
  private var waitingForTransition = false
  private var appliedPoints: PresentationDetents?
  private var appliedLock = false
  private var appliedHeight: CGFloat = .zero
  private weak var installedSheet: UISheetPresentationController?
  private weak var origin: UIView?

  override func mountChildComponentView(_ childComponentView: UIView, index: Int) {
    content.loadViewIfNeeded()
    content.body.insertSubview(childComponentView, at: index)
    content.view.setNeedsLayout()
  }

  override func unmountChildComponentView(_ childComponentView: UIView, index: Int) {
    childComponentView.removeFromSuperview()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    scheduleUpdate()
  }

  func scheduleUpdate() {
    guard !scheduled else { return }
    scheduled = true
    DispatchQueue.main.async { [self] in
      scheduled = false
      updatePresentation()
    }
  }

  private func updatePresentation() {
    let show = wantsOpen && window != nil && superview != nil
    if phase == .presented && !show {
      phase = .dismissing
      content.dismiss(animated: window != nil) { [self] in
        finished(interactive: false)
        scheduleUpdate()
      }
      return
    }
    guard show, !awaitingResponse else { return }
    if phase == .presented || phase == .presenting {
      configure()
      return
    }
    guard phase == .hidden, !waitingForTransition, var presenter = window?.rootViewController else { return }
    while let next = presenter.presentedViewController { presenter = next }
    if (presenter.isBeingDismissed || presenter.isBeingPresented),
       let coordinator = presenter.transitionCoordinator {
      waitingForTransition = true
      if coordinator.animate(alongsideTransition: nil, completion: { [weak self] _ in
        self?.waitingForTransition = false
        self?.scheduleUpdate()
      }) { return }
      waitingForTransition = false
    }
    guard presenter.viewIfLoaded?.window != nil else { return }
    origin = UIAccessibility.focusedElement(using: .notificationVoiceOver) as? UIView
    content.modalPresentationStyle = isPopover ? .popover : .pageSheet
    content.popoverPresentationController?.delegate = self
    if let popover = content.popoverPresentationController {
      let tagView = anchorTag.flatMap { appContext?.findView(withTag: $0, ofType: UIView.self) }
      if let rect = anchorRect, let window {
        popover.sourceView = window
        popover.sourceRect = rect
      } else if anchorID == nil, let source = tagView, source.window === window {
        popover.sourceView = source
        popover.sourceRect = source.bounds
      } else {
        popover.permittedArrowDirections = .any
        SystemPresentations.anchor(popover, to: anchorID, in: presenter.view)
      }
      origin = popover.sourceView
    }
    configure()
    phase = .presenting
    presenter.present(content, animated: true) { [self] in
      guard phase == .presenting else { return }
      phase = .presented
      scheduleUpdate()
    }
  }

  private func configure() {
    let fitted = max(PlatformLayout.minimumSheetHeight, fitHeight)
    if isPopover { content.preferredContentSize = CGSize(width: PlatformLayout.popoverWidth, height: min(PlatformLayout.maximumPopoverHeight, fitted)) }
    if content.isModalInPresentation != !dismissible {
      content.isModalInPresentation = !dismissible
      UIMenuSystem.main.setNeedsRebuild()
    }
    let popover = content.popoverPresentationController
    let sheet = isPopover ? popover?.adaptiveSheetPresentationController : content.sheetPresentationController
    SystemPresentations.styleContent(content, sheet: sheet, anchored: content.isAnchoredPopover)
    guard let sheet else { return }
    let detents = isPopover ? PresentationDetents([["type": "percent", "value": 100], ["type": "fit"]]) : points
    guard !detents.points.isEmpty else { return }
    sheet.delegate = self
    let target = isPopover ? 1 : min(position, detents.points.count - 1)
    if installedSheet !== sheet || detents != appliedPoints || appliedLock != locked ||
      (locked && sheet.selectedDetentIdentifier != detents.identifier(target)) {
      installedSheet = sheet
      appliedPoints = detents
      appliedLock = locked
      detents.configure(sheet, position: target, locked: locked) { [weak self] in
        max(PlatformLayout.minimumSheetHeight, self?.fitHeight ?? .zero) + PlatformLayout.sheetHandleInset
      }
    } else if !isPopover && sheet.selectedDetentIdentifier != detents.identifier(target) {
      sheet.animateChanges { sheet.selectedDetentIdentifier = detents.identifier(target) }
    }
    if appliedHeight != fitHeight {
      appliedHeight = fitHeight
      sheet.invalidateDetents()
    }
  }

  func presentationControllerShouldDismiss(_ presentationController: UIPresentationController) -> Bool { dismissible }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    finished(interactive: true)
  }

  private func finished(interactive: Bool) {
    phase = .hidden
    installedSheet = nil
    awaitingResponse = interactive
    onRemoved(["interactive": interactive])
    if let origin, origin.window != nil, UIAccessibility.isVoiceOverRunning {
      UIAccessibility.post(notification: .screenChanged, argument: origin)
    }
  }

  func sheetPresentationControllerDidChangeSelectedDetentIdentifier(_ sheetPresentationController: UISheetPresentationController) {
    guard !isPopover, let id = sheetPresentationController.selectedDetentIdentifier,
          let index = points.points.indices.first(where: { points.identifier($0) == id }) else { return }
    awaitingResponse = true
    onSelectedPosition(["position": index])
  }
}

final class PresentationContentController: UIViewController {
  // Keep the Fabric body directly constrained to the controller’s safe area.
  // UIKit sets its final AX frames before its presentation animation finishes.
  private final class Body: UIView {
    private var explicitlyHidden = false
    var movingIntoPlace = false {
      didSet { super.accessibilityElementsHidden = explicitlyHidden || movingIntoPlace }
    }
    override var accessibilityElementsHidden: Bool {
      get { super.accessibilityElementsHidden }
      set {
        explicitlyHidden = newValue
        super.accessibilityElementsHidden = newValue || movingIntoPlace
      }
    }
  }
  private let contentBody = Body()
  var body: UIView { contentBody }
  let onSize: (CGSize) -> Void
  private let touches = RCTSurfaceTouchHandler()
  private var lastSize = CGSize.zero
  private weak var contentScroll: UIScrollView?
  private var bodyTop: NSLayoutConstraint?

  private let onDismissRequest: () -> Void

  init(onSize: @escaping (CGSize) -> Void, onDismissRequest: @escaping () -> Void) {
    self.onSize = onSize
    self.onDismissRequest = onDismissRequest
    super.init(nibName: nil, bundle: nil)
  }

  override var canBecomeFirstResponder: Bool { true }

  var dismissCommand: UIKeyCommand? {
    guard !isModalInPresentation, presentedViewController == nil else { return nil }
    let escape = UIKeyCommand(input: UIKeyCommand.inputEscape, modifierFlags: [], action: #selector(thestralDismissPresentation(_:)))
    escape.wantsPriorityOverSystemBehavior = true
    return escape
  }

  override var keyCommands: [UIKeyCommand]? {
    guard let dismissCommand else { return super.keyCommands }
    return (super.keyCommands ?? []) + [dismissCommand]
  }

  override func viewWillAppear(_ animated: Bool) {
    super.viewWillAppear(animated)
    contentBody.movingIntoPlace = animated
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    contentBody.movingIntoPlace = false
    if !view.hasFirstResponder, presentedViewController == nil { becomeFirstResponder() }
    if #available(iOS 26, *) { CommandScopeView.configureMainMenu() }
    UIMenuSystem.main.setNeedsRebuild()
  }

  override func viewDidDisappear(_ animated: Bool) {
    super.viewDidDisappear(animated)
    contentBody.movingIntoPlace = false
    if isFirstResponder { resignFirstResponder() }
    UIMenuSystem.main.setNeedsRebuild()
  }

  @objc func thestralDismissPresentation(_ command: UIKeyCommand) {
    guard !isModalInPresentation, presentedViewController == nil else { return }
    onDismissRequest()
  }

  @available(*, unavailable)
  required init?(coder: NSCoder) { fatalError() }

  override func loadView() {
    view = UIView()
    view.addSubview(body)
    body.clipsToBounds = true
    bodyTop = SystemPresentations.constrainBody(body, in: view, keyboardTop: view.keyboardLayoutGuide.topAnchor)
    touches.attach(to: view)
  }

  var isAnchoredPopover: Bool {
    guard let popover = popoverPresentationController else { return false }
    // The content of an anchored iPad popover has compact traits of its own.
    return popover.sourceView?.window?.traitCollection.horizontalSizeClass == .regular
  }

  override func viewWillLayoutSubviews() {
    super.viewWillLayoutSubviews()
    bodyTop?.constant = isAnchoredPopover ? .zero : PlatformLayout.sheetHandleInset
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    if body.bounds.size != lastSize && !body.bounds.isEmpty {
      lastSize = body.bounds.size
      onSize(lastSize)
    }
    let scroll = firstScroll(in: body)
    if scroll !== contentScroll {
      contentScroll = scroll
      setContentScrollView(scroll, for: [.top, .bottom])
    }
  }

  private func firstScroll(in view: UIView) -> UIScrollView? {
    if let scroll = view as? UIScrollView { return scroll }
    for child in view.subviews {
      if let scroll = firstScroll(in: child) { return scroll }
    }
    return nil
  }
}

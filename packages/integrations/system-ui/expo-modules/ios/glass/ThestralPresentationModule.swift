import ExpoModulesCore
import React
import UIKit

public final class ThestralPresentationModule: Module {
  @MainActor private lazy var sessions = PresentationSessions()

  public func definition() -> ModuleDefinition {
    Name("ThestralPresentation")
    Constant("portalRelay") { true }
    View(PresentationContentView.self) {
      Events("onViewport", "onSelectedPosition", "onRemoved", "onAppear", "onTransition")
      Prop("kind") { (view, kind: String?) in view.isPopover = kind == "popover" }
      Prop("popoverBackground") { (view, color: UIColor?) in view.popoverBackground = color }
      Prop("prefersFormSheet") { (view, prefer: Bool?) in view.prefersFormSheet = prefer ?? false }
      Prop("managesCloseFocus") { (view, managed: Bool?) in view.managesCloseFocus = managed ?? false }
      Prop("open") { (view, open: Bool) in view.wantsOpen = open }
      Prop("skipNextAnimation") { (view, skip: Bool?) in view.skipNextAnimation = skip ?? false }
      Prop("revision") { (view, _: Int) in view.awaitingResponse = false }
      Prop("appearance") { (view, scheme: String?) in
        view.content.overrideUserInterfaceStyle = scheme == "dark" ? .dark : scheme == "light" ? .light : .unspecified
      }
      Prop("snapPoints") { (view, points: [[String: Any]]?) in
        view.points = PresentationDetents(points ?? [])
      }
      Prop("position") { (view, value: Int) in view.position = value }
      Prop("allowBackgroundInteraction") { (view, allowed: Bool?) in view.allowBackgroundInteraction = allowed ?? false }
      Prop("dismissOnOverlayPress") { (view, allowed: Bool?) in view.dismissOnOverlayPress = allowed ?? true }
      Prop("dismissible") { (view, value: Bool) in view.dismissible = value }
      Prop("disableDrag") { (view, value: Bool) in view.locked = value }
      Prop("placement") { (view, placement: String?) in view.placement = placement }
      Prop("anchorID") { (view, id: String?) in view.anchorID = id }
      Prop("anchorTag") { (view, tag: Int?) in view.anchorTag = tag }
      Prop("anchorRect") { (view, rect: CGRect?) in view.anchorRect = rect }
      Prop("fitWidth") { (view, width: CGFloat?) in view.fitWidth = width ?? .zero }
      Prop("showsGrabber") { (view, visible: Bool?) in view.showsGrabber = visible }
      Prop("fitHeight") { (view, height: CGFloat?) in view.fitHeight = height }
      OnViewDidUpdateProps { view in view.commitProps() }
    }
    View(PortalRelayView.self) {
      Prop("portalName") { (view, name: String?) in view.portalName = name }
      Prop("destination") { (view, destination: Bool) in view.destination = destination }
      Prop("passThrough") { (view, pass: Bool) in view.passThrough = pass }
      OnViewDidUpdateProps { view in view.connect() }
    }
    AsyncFunction("share") { (request: [String: Any], promise: Promise) in
      self.start("share", request: request, promise: promise)
    }.runOnQueue(.main)
    AsyncFunction("alert") { (request: [String: Any], promise: Promise) in
      self.start("alert", request: request, promise: promise)
    }.runOnQueue(.main)
    AsyncFunction("dismissAlert") { (id: String) in
      MainActor.assumeIsolated { self.sessions.dismissAlert(id) }
    }.runOnQueue(.main)
    AsyncFunction("actionSheet") { (request: [String: Any], promise: Promise) in
      self.start("actionSheet", request: request, promise: promise)
    }.runOnQueue(.main)
    OnDestroy {
      DispatchQueue.main.async {
        self.sessions.close()
      }
    }
  }

  private func start(_ kind: String, request: [String: Any], promise: Promise) {
    MainActor.assumeIsolated {
      guard let root = Utilities.keyWindow()?.rootViewController, sessions.available else {
        promise.reject("ERR_PRESENTATION_UNAVAILABLE", "Another presentation is active or the application window is unavailable.")
        return
      }
      do {
        try sessions.start(kind, request: request, root: root) { result in
          switch result {
          case .success(let data): promise.resolve(data)
          case .failure(let error): promise.reject(error)
          }
        }
      } catch {
        promise.reject(error)
      }
    }
  }
}

@MainActor
final class PresentationSessions {
  private var active: PresentationSession?
  private var pending: PresentationSession?
  var available: Bool { active == nil || (active?.closing == true && pending == nil) }

  func start(_ kind: String, request: [String: Any], root: UIViewController,
             complete: @escaping (Result<[String: Any], Error>) -> Void) throws {
    guard available else { throw PresentationFailure("Another presentation is active.") }
    let session = PresentationSession(kind: kind, request: request, root: root)
    try session.configure(request)
    session.complete = { [weak self, weak session] result in
      if let self, let session {
        if self.pending === session { self.pending = nil }
        if self.active === session {
          self.active = self.pending
          self.pending = nil
          self.active?.show()
        }
      }
      complete(result)
    }
    // A new dispatch can cross the bridge while UIKit is closing the previous
    // window. A queued replacement is itself cancellable before it appears.
    if active != nil { pending = session }
    else {
      active = session
      session.show()
    }
  }

  func dismissAlert(_ id: String) {
    if pending?.id == id { pending?.close() }
    else if active?.id == id { active?.close() }
  }

  func close() {
    pending?.close()
    active?.close()
  }
}

// Parent-driven dismissal does not call UIAdaptivePresentationControllerDelegate.
// Observe window removal without replacing UIKit's alert or activity delegates.
private final class PresentationLifetime: UIView {
  var detached: (() -> Void)?
  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil { DispatchQueue.main.async { [weak self] in self?.detached?() } }
  }
}

@MainActor
private final class PresentationSession: NSObject, UIPopoverPresentationControllerDelegate {
  let kind: String
  let id: String?
  private weak var root: UIViewController?
  private let anchor: String?
  var complete: ((Result<[String: Any], Error>) -> Void)?
  private(set) var closing = false
  private var controller: UIViewController?

  init(kind: String, request: [String: Any], root: UIViewController) {
    self.kind = kind
    self.id = kind == "alert" ? request["id"] as? String : nil
    self.root = root
    self.anchor = request["anchorID"] as? String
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
        if self?.closing == false { self?.finish(["action": id, "values": values]) }
      }
    }
  }

  func show() {
    guard complete != nil, !closing, let controller else { return }
    guard let root else { cancel(); return }
    var host = root
    while let presented = host.presentedViewController {
      if let transition = presented.transitionCoordinator,
         presented.isBeingPresented || presented.isBeingDismissed {
        if transition.animate(alongsideTransition: nil, completion: { [weak self] _ in
          DispatchQueue.main.async { self?.show() }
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
    let lifetime = PresentationLifetime()
    lifetime.isUserInteractionEnabled = false
    lifetime.detached = { [weak self, weak controller] in
      guard let controller, controller.viewIfLoaded?.window == nil else { return }
      if let transition = controller.transitionCoordinator,
         transition.animate(alongsideTransition: nil, completion: { [weak self] context in
           if !context.isCancelled { self?.cancelIfDetached() }
         }) { return }
      self?.cancelIfDetached()
    }
    if controller is UIActivityViewController {
      // Forcing the remote activity view to load before presentation changes
      // UIKit's sheet geometry. Observe its container after the transition.
      host.present(controller, animated: true) { [weak self, weak controller] in
        guard let container = controller?.presentationController?.containerView,
              container.window != nil else {
          self?.cancelIfDetached()
          return
        }
        container.addSubview(lifetime)
      }
    } else {
      controller.view.addSubview(lifetime)
      host.present(controller, animated: true) { [weak self] in
        if self?.closing == true { self?.dismissController() }
      }
    }
    if controller.presentingViewController == nil { cancel() }
  }

  private func cancelIfDetached() {
    guard !closing else { return }
    guard controller?.presentingViewController == nil || controller?.isBeingDismissed == true else { return }
    cancel()
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { cancel() }

  private func cancel() {
    if kind == "share" { finish(["completed": false, "activityType": NSNull()]) }
    else { finish(["action": NSNull(), "values": SystemPresentations.values(in: controller as? UIAlertController)]) }
  }

  func close() {
    guard !closing, complete != nil else { return }
    closing = true
    if kind == "alert", controller?.isBeingPresented == true {
      // UIKit ignores dismissals during presentation. Its completion retries it.
      return
    }
    dismissController()
  }

  private func dismissController() {
    guard let controller, controller.presentingViewController != nil else { cancel(); return }
    controller.dismiss(animated: false) { [self] in cancel() }
  }

  private func finish(_ result: [String: Any]) {
    let callback = complete
    complete = nil
    callback?(.success(result))
  }

  private func fail(_ error: Error) {
    let callback = complete
    complete = nil
    callback?(.failure(error))
  }
}

/// Fabric retains the React tree in place while UIKit hosts its single native child.
final class PresentationContentView: ExpoView, UIPopoverPresentationControllerDelegate, UISheetPresentationControllerDelegate {
  let onViewport = EventDispatcher()
  let onSelectedPosition = EventDispatcher()
  let onRemoved = EventDispatcher()
  let onAppear = EventDispatcher()
  let onTransition = EventDispatcher()
  private var transitionCause: String?

  private func startTransition(_ cause: String) {
    guard prefersFormSheet, transitionCause != cause else { return }
    endTransition(finished: false)
    transitionCause = cause
    onTransition(["cause": cause, "phase": "start"])
  }

  private func endTransition(finished: Bool) {
    guard let cause = transitionCause else { return }
    transitionCause = nil
    onTransition(["cause": cause, "phase": "end", "finished": finished])
  }

  fileprivate lazy var content: PresentationContentController = PresentationContentController(onSize: { [weak self] size in
    self?.onViewport(["width": size.width, "height": size.height])
  }, onDismissRequest: { [weak self] in
    self?.dismissAfterEscape()
  })

  private func dismissAfterEscape() {
    guard phase == .presented, dismissible else { return }
    dismissStack(interactive: true)
  }

  private func dismissStack(interactive: Bool) {
    guard phase == .presented, !waitingForTransition else { return }
    if let child = content.presentedViewController as? PresentationContentController {
      // Calling dismiss on our presenter also tears down every presentation
      // above us. Wait for that owner's actual removal, including an
      // interactive dismissal. Reconcile a reopen before trying again.
      child.afterRemoval = { [self] in
        if interactive { dismissAfterEscape() }
        else { scheduleUpdate() }
      }
      return
    }
    var current: UIViewController? = content
    while let controller = current {
      if let transition = controller.transitionCoordinator {
        waitingForTransition = true
        if transition.animate(alongsideTransition: nil, completion: { [self] _ in
          DispatchQueue.main.async { [self] in
            waitingForTransition = false
            if interactive { dismissAfterEscape() }
            else { scheduleUpdate() }
          }
        }) { return }
        waitingForTransition = false
      }
      current = controller.presentedViewController
    }
    guard let presenter = content.presentingViewController else {
      finished(interactive: interactive)
      return
    }
    phase = .dismissing
    startTransition("exit")
    // Dismissing through content itself would dismiss only its presented child.
    presenter.dismiss(animated: window != nil) { [self] in
      finished(interactive: interactive)
      scheduleUpdate()
    }
  }
  var isPopover = false
  var popoverBackground: UIColor?
  var prefersFormSheet = false { didSet { observeDialogRequest() } }
  var managesCloseFocus = false
  private(set) var restoresVoiceOverFocus = true
  var wantsOpen = false { didSet { observeDialogRequest() } }
  var skipNextAnimation = false
  private var entry = SheetEntryAnimation()
  var awaitingResponse = false
  var position = 0
  var points = PresentationDetents([])
  var fitHeight: CGFloat?
  var fitWidth: CGFloat = .zero
  var showsGrabber: Bool?
  var locked = false
  var dismissible = true
  var dismissOnOverlayPress = true
  var allowBackgroundInteraction = false
  var placement: String?
  var anchorID: String?
  var anchorTag: Int?
  var anchorRect: CGRect?

  private var phase = ContentPresentationPhase.hidden
  private var scheduled = false
  private var waitingForTransition = false
  private var appliedPoints: PresentationDetents?
  private var appliedLock = false
  private var appliedHeight: CGFloat?
  private weak var installedSheet: UISheetPresentationController?
  private weak var origin: UIView?

  private func observeDialogRequest() {
    if prefersFormSheet && wantsOpen { phase.requestDialog() }
  }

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

  func commitProps() {
    // A closing commit can already have removed the JS handler. Its last
    // open value decides whether JS must get the first chance to cancel.
    if wantsOpen { restoresVoiceOverFocus = !prefersFormSheet || !managesCloseFocus }
    entry.update(open: wantsOpen, skipNextAnimation: skipNextAnimation)
    scheduleUpdate()
  }

  private func scheduleUpdate() {
    guard !scheduled else { return }
    scheduled = true
    DispatchQueue.main.async { [self] in
      scheduled = false
      updatePresentation()
    }
  }

  private var attached: Bool { window != nil && superview != nil }

  private func updatePresentation() {
    if prefersFormSheet {
      switch phase.reconcileDialog(open: wantsOpen, awaitingResponse: awaitingResponse, attached: attached) {
      case .cancelledOpen:
        onRemoved(["interactive": false])
        restoreFocus()
        return
      case .restoreFocus:
        restoreFocus()
        return
      case .none: break
      }
      // The initial null height represents a pending body. Zero is a
      // completed layout. A cancellation above must always reach JS.
      if phase == .pendingDialog, fitHeight == nil, !points.points.isEmpty,
         points.points[max(0, min(position, points.points.count - 1))] == .fit { return }
    }
    let show = wantsOpen && attached
    if phase == .presented && !show {
      dismissStack(interactive: false)
      return
    }
    guard show, !awaitingResponse else { return }
    if phase == .presented || phase == .presenting {
      configure()
      return
    }
    guard phase == .hidden || phase == .pendingDialog, !waitingForTransition,
          var presenter = window?.rootViewController else { return }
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
    // A declined dismissal re-presents the same dialog. Preserve its opener.
    if !prefersFormSheet || origin == nil {
      origin = UIAccessibility.focusedElement(using: .notificationVoiceOver) as? UIView
    }
    content.modalPresentationStyle = isPopover ? .popover : SystemPresentations.sheetStyle(
      prefersFormSheet: prefersFormSheet, width: presenter.traitCollection.horizontalSizeClass
    )
    content.popoverPresentationController?.delegate = self
    if let popover = content.popoverPresentationController {
      updateAnchor(popover, in: presenter.view)
      // Only the opener receives focus on dismissal, even if the app later
      // moves the popover to a different control.
      origin = popover.sourceView
    }
    configure()
    phase = .presenting
    startTransition("enter")
    presenter.present(content, animated: entry.consumeAnimated()) { [self] in
      guard phase == .presenting else { return }
      phase = .presented
      let visible = wantsOpen && attached
      endTransition(finished: visible)
      if visible { onAppear() }
      scheduleUpdate()
    }
  }

  private func updateAnchor(_ popover: UIPopoverPresentationController, in host: UIView) {
    popover.permittedArrowDirections = SystemPresentations.arrow(for: placement)
    if let rect = anchorRect, let window {
      popover.sourceView = window
      popover.sourceRect = rect
    } else if anchorID == nil, let tag = anchorTag,
              let source = appContext?.findView(withTag: tag, ofType: UIView.self), source.window === window {
      popover.sourceView = source
      popover.sourceRect = source.bounds
    } else {
      SystemPresentations.anchor(popover, to: anchorID, in: host)
    }
  }

  private func configure() {
    if isPopover, let window {
      let available = window.bounds.inset(by: window.safeAreaInsets).size
      let fitting = content.body.systemLayoutSizeFitting(UIView.layoutFittingCompressedSize)
      let width = fitWidth > 0 ? fitWidth : fitting.width
      let measured = fitHeight ?? .zero
      let height = measured > 0 ? measured : fitting.height
      if let popover = content.popoverPresentationController, let presenter = content.presentingViewController {
        updateAnchor(popover, in: presenter.view)
      }
      if width > 0 && height > 0 {
        content.preferredContentSize = CGSize(width: min(available.width, width), height: min(available.height, height))
      }
    }
    let preventsAllDismissals = !dismissible && !dismissOnOverlayPress
    if content.isModalInPresentation != preventsAllDismissals {
      content.isModalInPresentation = preventsAllDismissals
      UIMenuSystem.main.setNeedsRebuild()
    }
    let popover = content.popoverPresentationController
    let sheet = isPopover ? popover?.adaptiveSheetPresentationController : content.sheetPresentationController
    content.prepareBackground(dialog: prefersFormSheet, popover: isPopover, popoverBackground: popoverBackground)
    SystemPresentations.styleContent(content, sheet: sheet, anchored: content.isAnchoredPopover)
    guard let sheet else { return }
    let detents = points
    guard !detents.points.isEmpty else { return }
    sheet.delegate = self
    let target = max(0, min(position, detents.points.count - 1))
    if installedSheet !== sheet || detents != appliedPoints || appliedLock != locked ||
      (locked && sheet.selectedDetentIdentifier != detents.identifier(target)) {
      installedSheet = sheet
      appliedPoints = detents
      appliedLock = locked
      detents.configure(sheet, position: target, locked: locked) { [weak self] in
        self?.fitHeight ?? .zero
      }
    } else if !isPopover && sheet.selectedDetentIdentifier != detents.identifier(target) {
      sheet.animateChanges { sheet.selectedDetentIdentifier = detents.identifier(target) }
    }
    // UIKit uses the highest permitted identifier for both dimming and
    // hit testing. A locked sheet installs only its selected stop.
    let interactiveBackground = allowBackgroundInteraction && !isPopover
    if prefersFormSheet { content.view.accessibilityViewIsModal = !interactiveBackground }
    let undimmed = interactiveBackground ? sheet.detents.last?.identifier : nil
    if sheet.largestUndimmedDetentIdentifier != undimmed {
      sheet.largestUndimmedDetentIdentifier = undimmed
    }
    sheet.prefersGrabberVisible = !locked && (showsGrabber ?? (detents.points.count > 1))
    if appliedHeight != fitHeight {
      appliedHeight = fitHeight
      sheet.invalidateDetents()
    }
  }

  func presentationControllerShouldDismiss(_ presentationController: UIPresentationController) -> Bool {
    // UIKit sends both outside taps and a downward drag through the same
    // delegate. A drag has an active pan or an interactive transition.
    let interactive = presentationController.presentedViewController.transitionCoordinator?.isInteractive == true
    let views = [presentationController.presentedView, presentationController.containerView, content.viewIfLoaded]
    let dragging = views.contains { view in
      view?.gestureRecognizers?.contains { recognizer in
        recognizer is UIPanGestureRecognizer && [.began, .changed, .ended].contains(recognizer.state)
      } == true
    }
    return interactive || dragging ? dismissible && !locked : dismissOnOverlayPress
  }

  func presentationControllerWillDismiss(_ presentationController: UIPresentationController) {
    guard phase == .presented, prefersFormSheet else { return }
    startTransition("exit")
    // A swipe can be reversed without a didDismiss notification.
    presentationController.presentedViewController.transitionCoordinator?.animate(
      alongsideTransition: nil
    ) { [weak self] context in
      if context.isCancelled { self?.endTransition(finished: false) }
    }
  }

  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
    finished(interactive: true)
  }

  private func finished(interactive: Bool) {
    guard phase == .presented || phase == .presenting || phase == .dismissing else { return }
    startTransition("exit")
    endTransition(finished: interactive || !wantsOpen)
    let effect = phase.removed(dialogStillOpen: prefersFormSheet && wantsOpen, attached: attached)
    installedSheet = nil
    awaitingResponse = interactive
    let resume = content.afterRemoval
    content.afterRemoval = nil
    defer { resume?() }
    onRemoved(["interactive": interactive])
    if effect == .restoreFocus { restoreFocus() }
  }

  private func restoreFocus() {
    defer { origin = nil }
    if restoresVoiceOverFocus, let origin, origin.window != nil, UIAccessibility.isVoiceOverRunning {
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
  var afterRemoval: (() -> Void)?
  private let contentBody = Body()
  var body: UIView { contentBody }
  let onSize: (CGSize) -> Void
  private let touches = RCTSurfaceTouchHandler()
  private var lastSize = CGSize.zero
  private weak var contentScroll: UIScrollView?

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
    if !liquidGlassActive { view.backgroundColor = .systemBackground }
    view.addSubview(body)
    body.clipsToBounds = true
    _ = SystemPresentations.constrainBody(body, in: view, keyboardTop: view.keyboardLayoutGuide.topAnchor)
    touches.attach(to: view)
  }

  // Cover the controller, including the area below Fabric's safe-area body.
  // Ordinary sheets and anchored popovers keep UIKit's own glass material.
  func prepareBackground(dialog: Bool, popover: Bool, popoverBackground: UIColor? = nil) {
    if popover && !isAnchoredPopover {
      view.backgroundColor = popoverBackground ?? .systemBackground
    } else {
      view.backgroundColor = !liquidGlassActive || dialog ? .systemBackground : nil
    }
  }

  var isAnchoredPopover: Bool {
    guard let popover = popoverPresentationController else { return false }
    // The content of an anchored iPad popover has compact traits of its own.
    return popover.sourceView?.window?.traitCollection.horizontalSizeClass == .regular
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    if body.bounds.size != lastSize && !body.bounds.isEmpty {
      lastSize = body.bounds.size
      onSize(lastSize)
    }
    if let contentScroll, contentScroll.isDescendant(of: body), verticalArea(contentScroll) > 0,
       contentScroll.bounds.width >= body.bounds.width, contentScroll.bounds.height >= body.bounds.height { return }
    let scroll = primaryScroll(in: body)
    if scroll !== contentScroll {
      contentScroll = scroll
      setContentScrollView(scroll, for: [.top, .bottom])
    }
  }

  private func verticalArea(_ scroll: UIScrollView) -> CGFloat {
    guard scroll.isScrollEnabled, !scroll.isHidden, scroll.alpha > 0,
          scroll.alwaysBounceVertical || scroll.contentSize.height > scroll.bounds.height else { return 0 }
    let shown = body.convert(scroll.bounds, from: scroll).intersection(body.bounds)
    return shown.width * shown.height
  }

  private func primaryScroll(in view: UIView) -> UIScrollView? {
    guard !view.isHidden, view.alpha > 0 else { return nil }
    var winner = view as? UIScrollView
    var area = winner.map(verticalArea) ?? 0
    for child in view.subviews {
      guard let candidate = primaryScroll(in: child) else { continue }
      let visible = verticalArea(candidate)
      if visible > area { winner = candidate; area = visible }
    }
    return area > 0 ? winner : nil
  }
}

/// The portal remains in Fabric's view hierarchy. This child controller owns
/// only the keyboard focus boundary, without presenting a second window.
final class DrawnModalFocusController: UIViewController {
  private weak var precedingFocus: UIView?
  private weak var precedingResponder: UIView?

  func contain(_ scope: CommandScopeView, in host: UIViewController) {
    precedingFocus = nil
    precedingResponder = nil
    let focused = UIFocusSystem.focusSystem(for: host)?.focusedItem as? UIView
    if let focused, !focused.isDescendant(of: scope) { precedingFocus = focused }
    if let responder = host.view.firstResponderView, !responder.isDescendant(of: scope) {
      precedingResponder = responder
    }
    host.addChild(self)
    if viewIfLoaded !== scope { view = scope }
    didMove(toParent: host)
    DispatchQueue.main.async { [weak self] in self?.enter() }
  }

  private func enter() {
    guard parent != nil, let scope = viewIfLoaded as? CommandScopeView, scope.isFrontmostModal else { return }
    if scope.hasFirstResponder && !scope.isFirstResponder { return }
    if !scope.isFirstResponder { scope.becomeFirstResponder() }
    let system = UIFocusSystem.focusSystem(for: scope)
    system?.requestFocusUpdate(to: scope)
    system?.updateFocusIfNeeded()
  }

  override func shouldUpdateFocus(in context: UIFocusUpdateContext) -> Bool {
    permitsFocus(to: context.nextFocusedView) && super.shouldUpdateFocus(in: context)
  }

  func permitsFocus(to destination: UIView?) -> Bool {
    guard let scope = viewIfLoaded as? CommandScopeView, scope.isFrontmostModal,
          destination?.isDescendant(of: scope) != true else { return true }
    // Do not re-enter UIKit's focus engine from inside a focus update.
    DispatchQueue.main.async { [weak self] in self?.enter() }
    return false
  }

  func releaseFocus() {
    guard let host = parent, let scope = viewIfLoaded as? CommandScopeView else { return }
    let owned = scope.hasFirstResponder || !host.view.hasFirstResponder
    willMove(toParent: nil)
    removeFromParent()
    if scope.isFirstResponder { scope.resignFirstResponder() }
    else if scope.hasFirstResponder { scope.endEditing(true) }
    guard owned, let window = host.view.window, window.isKeyWindow,
          host.presentedViewController == nil else { return }
    // Sibling modals can mount before either deferred focus request runs.
    // A shared snapshot of the background must not bypass the lower modal.
    let remaining = host.children.compactMap { $0 as? DrawnModalFocusController }.first {
      ($0.viewIfLoaded as? CommandScopeView)?.isFrontmostModal == true
    }
    func canRestore(_ target: UIView) -> Bool {
      guard target.window === window else { return false }
      guard let boundary = remaining?.viewIfLoaded else { return true }
      return target.isDescendant(of: boundary)
    }
    if let responder = precedingResponder, canRestore(responder) {
      responder.becomeFirstResponder()
    }
    remaining?.enter()
    if let focused = precedingFocus, canRestore(focused) {
      let system = UIFocusSystem.focusSystem(for: host)
      system?.requestFocusUpdate(to: focused)
      system?.updateFocusIfNeeded()
    }
  }
}

private extension UIView {
  var firstResponderView: UIView? {
    if isFirstResponder { return self }
    for child in subviews {
      if let responder = child.firstResponderView { return responder }
    }
    return nil
  }
}

/// Fabric mounts and unmounts at the source. Only UIKit parentage follows
/// the slot, which may arrive a commit later or be replaced while typing.
final class PortalRelayView: ExpoView {
  private static var live: [Endpoint] = []
  private final class Endpoint {
    weak var view: PortalRelayView?
    init(_ view: PortalRelayView) { self.view = view }
  }
  var portalName: String?
  var destination = false
  var passThrough = false
  private var owned: [UIView] = []
  private weak var waitingFocus: UIView?
  private var selection: UITextRange?

  // UIKit can resign the responder before didMoveToWindow. Capture the
  // editor while the old target is still in the window.
  override func willMove(toWindow newWindow: UIWindow?) {
    if newWindow == nil, destination {
      for source in Self.live.compactMap(\.view) where !source.destination {
        for child in source.owned where child.superview === self { source.rememberFocus(in: child) }
      }
    }
    super.willMove(toWindow: newWindow)
  }

  private func rememberFocus(in child: UIView) {
    guard let editor = child.firstResponderView else { return }
    waitingFocus = editor
    selection = (editor as? UITextInput)?.selectedTextRange
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    connect()
  }

  func connect() {
    let active = window != nil && portalName != nil
    Self.live.removeAll { $0.view == nil || (!active && $0.view === self) }
    if active && !Self.live.contains(where: { $0.view === self }) { Self.live.append(Endpoint(self)) }
    let live = Self.live.compactMap(\.view)
    if !active { place(in: nil) }
    for source in live where !source.destination {
      let host = live.last {
        $0.destination && $0.portalName == source.portalName &&
          $0.appContext === source.appContext && $0.window?.windowScene === source.window?.windowScene
      }
      source.place(in: source.passThrough ? source : host)
    }
  }

  override func mountChildComponentView(_ childComponentView: UIView, index: Int) {
    owned.insert(childComponentView, at: index)
    connect()
  }

  override func unmountChildComponentView(_ childComponentView: UIView, index: Int) {
    owned.removeAll { $0 === childComponentView }
    if waitingFocus?.isDescendant(of: childComponentView) == true {
      waitingFocus = nil
      selection = nil
    }
    childComponentView.removeFromSuperview()
  }

  private func place(in host: UIView?) {
    for (index, child) in owned.enumerated() {
      guard let host, !host.isDescendant(of: child) else {
        rememberFocus(in: child)
        child.removeFromSuperview()
        continue
      }
      if child.superview === host && host.subviews.firstIndex(of: child) == index { continue }
      rememberFocus(in: child)
      host.insertSubview(child, at: index)
      guard let editor = waitingFocus, editor.isDescendant(of: child) else { continue }
      if !editor.isFirstResponder && host.window?.firstResponderView == nil { editor.becomeFirstResponder() }
      if let selection { (editor as? UITextInput)?.selectedTextRange = selection }
      waitingFocus = nil
      selection = nil
    }
  }
}

import AuthenticationServices
import ExpoModulesCore
import MapKit
import PassKit
import PhotosUI
import UniformTypeIdentifiers

public final class ThestralPlacesModule: Module {
  private var session: PlaceServiceSession?
  private var payment: ApplePaymentSession?

  public func definition() -> ModuleDefinition {
    Name("ThestralPlaces")
    View(ServiceButtonView.self) {
      Events("onActivate")
      Prop("kind") { (view, kind: String) in view.kind = kind }
      Prop("enabled") { (view, enabled: Bool) in view.enabled = enabled }
      Prop("appearance") { (view, value: String?) in
        view.overrideUserInterfaceStyle = value == "dark" ? .dark : value == "light" ? .light : .unspecified
      }
      Prop("identifier") { (view, value: String?) in view.identifier = value }
      OnViewDidUpdateProps { view in view.update() }
    }
    View(PlaceMapView.self) {
      Events("onSelectPlace", "onClusterCounts")
      Prop("places") { (view, places: [[String: Any]]) in view.places.updatePlaces(places) }
      Prop("clusterLabels") { (view, labels: [String: String]?) in view.places.updateClusterLabels(labels ?? [:]) }
      Prop("camera") { (view, camera: [String: Double]) in view.updateCamera(camera) }
      Prop("identifier") { (view, value: String?) in view.map.accessibilityIdentifier = value }
      Prop("mapLabel") { (view, value: String?) in view.map.accessibilityLabel = value }
    }
    View(PairedPhotoView.self) {
      Events("onPhotoReady")
      Prop("source") { (view, source: [String: String]) in view.load(source) }
      Prop("identifier") { (view, value: String?) in view.photo.accessibilityIdentifier = value }
      Prop("photoLabel") { (view, value: String?) in view.photo.accessibilityLabel = value }
    }
    AsyncFunction("signIn") { (promise: Promise) in self.start(.signIn, promise) }.runOnQueue(.main)
    AsyncFunction("addPass") { (url: String?, promise: Promise) in self.start(.wallet(url), promise) }.runOnQueue(.main)
    AsyncFunction("choosePhoto") { (promise: Promise) in self.start(.photo, promise) }.runOnQueue(.main)
    Function("canPay") { PKPaymentAuthorizationController.canMakePayments(usingNetworks: ApplePayment.networks) }
    AsyncFunction("startPayment") { (input: [String: String], promise: Promise) in
      MainActor.assumeIsolated {
        guard self.session == nil, self.payment == nil, let window = Utilities.keyWindow(),
              PKPaymentAuthorizationController.canMakePayments(usingNetworks: ApplePayment.networks),
              let request = ApplePayment.request(input) else {
          promise.reject("ERR_PAYMENT_UNAVAILABLE", "Apple Pay is unavailable for this request."); return
        }
        let session = ApplePaymentSession(request: request, window: window,
          authorization: { promise.resolve($0) }, released: { [weak self] in self?.payment = nil })
        self.payment = session
        session.present()
      }
    }.runOnQueue(.main)
    AsyncFunction("finishPayment") { (id: String, accepted: Bool) -> Bool in
      MainActor.assumeIsolated {
        guard let current = self.payment, id == current.id else { return false }
        return current.complete(accepted)
      }
    }.runOnQueue(.main)
    OnDestroy { DispatchQueue.main.async { self.session?.cancel(); self.payment?.close() } }
  }

  private func start(_ kind: PlaceServiceSession.Kind, _ promise: Promise) {
    MainActor.assumeIsolated {
      guard session == nil, payment == nil, let window = Utilities.keyWindow(), var host = window.rootViewController else {
        promise.reject("ERR_SERVICE_BUSY", "The service is already presenting or the window is unavailable.")
        return
      }
      while let next = host.presentedViewController { host = next }
      let current = PlaceServiceSession(promise: promise, host: host, window: window) { [weak self] in self?.session = nil }
      session = current
      current.start(kind)
    }
  }
}

final class ServiceButtonView: ExpoView {
  let onActivate = EventDispatcher()
  var kind = "", enabled = true
  var identifier: String?
  private var signature = ""
  private var control: UIControl?

  func update() {
    let lightInk = traitCollection.userInterfaceStyle == .dark
    let next = "\(kind)/\(lightInk)"
    if next != signature {
      signature = next
      control?.removeFromSuperview()
      switch kind {
      case "applePay":
        control = PKPaymentButton(paymentButtonType: .plain, paymentButtonStyle: lightInk ? .white : .black)
      case "appleSignIn":
        control = ASAuthorizationAppleIDButton(type: .signIn, style: lightInk ? .white : .black)
      case "appleWallet":
        control = PKAddPassButton(addPassButtonStyle: lightInk ? .blackOutline : .black)
      default: control = nil
      }
      if let control {
        addSubview(control)
        control.addTarget(self, action: #selector(activate), for: .touchUpInside)
        control.frame = bounds
      }
    }
    control?.accessibilityIdentifier = identifier
    if let control { setServiceButtonEnabled(control, enabled) }
  }

  @objc private func activate() { if enabled { onActivate() } }

  override func traitCollectionDidChange(_ previousTraitCollection: UITraitCollection?) {
    super.traitCollectionDidChange(previousTraitCollection)
    if previousTraitCollection?.userInterfaceStyle != traitCollection.userInterfaceStyle { update() }
  }

  override func layoutSubviews() { super.layoutSubviews(); control?.frame = bounds }
}

final class PlaceMapView: ExpoView {
  let places = PlaceMapAnnotations()
  var map: MKMapView { places.map }
  let onSelectPlace = EventDispatcher()
  let onClusterCounts = EventDispatcher()
  private var camera: [String: Double]?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    places.onSelect = { [weak self] id in self?.onSelectPlace(["id": id]) }
    places.onClusterCounts = { [weak self] counts in self?.onClusterCounts(["counts": counts]) }
    addSubview(map)
  }

  override func traitCollectionDidChange(_ previous: UITraitCollection?) {
    super.traitCollectionDidChange(previous)
    guard let previous else { return }
    let old = previous.preferredContentSizeCategory
    let current = traitCollection.preferredContentSizeCategory
    if old != current && (old.isAccessibilityCategory || current.isAccessibilityCategory) {
      places.refreshClusters()
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    let firstLayout = map.bounds.width == 0
    map.frame = bounds
    if firstLayout { positionCamera() }
  }

  func updateCamera(_ next: [String: Double]) {
    guard next != camera else { return }
    camera = next
    positionCamera()
  }

  private func positionCamera() {
    guard map.bounds.width > 0, let camera, let lat = camera["latitude"], let lon = camera["longitude"],
          let zoom = camera["zoom"], zoom.isFinite else { return }
    let coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lon)
    guard CLLocationCoordinate2DIsValid(coordinate) else { return }
    let span = min(179, Double(map.bounds.width) * 360 / (256 * pow(2, max(1, min(19, zoom)))))
    map.setRegion(MKCoordinateRegion(center: coordinate, span: MKCoordinateSpan(latitudeDelta: max(0.00001, min(170, span * cos(lat * .pi / 180) * Double(map.bounds.height / map.bounds.width))), longitudeDelta: span)), animated: false)
  }
}

final class AccessibleLivePhotoView: PHLivePhotoView {
  override func accessibilityActivate() -> Bool {
    guard livePhoto != nil else { return false }
    startPlayback(with: .full)
    return true
  }
}

final class PairedPhotoView: ExpoView {
  static let picked: NSCache<NSString, PHLivePhoto> = {
    let cache = NSCache<NSString, PHLivePhoto>()
    cache.countLimit = 8
    return cache
  }()
  let photo = AccessibleLivePhotoView()
  let onPhotoReady = EventDispatcher()
  private var request: PHLivePhotoRequestID?
  private var source: [String: String]?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    photo.contentMode = .scaleAspectFit
    photo.isAccessibilityElement = true
    photo.accessibilityTraits = [.image, .button, .startsMediaSession]
    addSubview(photo)
  }
  deinit { if let request { PHLivePhoto.cancelRequest(withRequestID: request) } }
  override func layoutSubviews() { super.layoutSubviews(); photo.frame = bounds }

  func load(_ next: [String: String]) {
    guard next != source else { return }
    source = next
    if let request { PHLivePhoto.cancelRequest(withRequestID: request) }
    request = nil
    photo.livePhoto = nil
    // Events must run after Expo installs the listener alongside these source props.
    DispatchQueue.main.async { [weak self] in
      guard let self, source == next else { return }
      if let id = next["identifier"] {
        setPhoto(Self.picked.object(forKey: id as NSString))
      } else if let image = next["imageURI"].flatMap(URL.init(string:)), image.isFileURL,
                let video = next["videoURI"].flatMap(URL.init(string:)), video.isFileURL {
        request = PHLivePhoto.request(withResourceFileURLs: [image, video], placeholderImage: nil,
            targetSize: .zero, contentMode: .aspectFit) { [weak self] live, info in
          guard (info[PHLivePhotoInfoIsDegradedKey] as? Bool) != true else { return }
          DispatchQueue.main.async {
            guard let self, self.source == next else { return }
            self.setPhoto(live)
          }
        }
      } else { setPhoto(nil) }
    }
  }
  private func setPhoto(_ live: PHLivePhoto?) {
    photo.livePhoto = live
    onPhotoReady(["ready": live != nil])
  }
}

@MainActor
private final class PlaceServiceSession: NSObject, ASAuthorizationControllerDelegate,
    ASAuthorizationControllerPresentationContextProviding, PHPickerViewControllerDelegate,
    UIDocumentPickerDelegate, @preconcurrency PKAddPassesViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
  enum Kind { case signIn, wallet(String?), photo }
  private var promise: Promise?
  private weak var host: UIViewController?
  private let window: UIWindow
  private let releaseSession: () -> Void
  private var authorization: ASAuthorizationController?
  private var importedPass: PKPass?
  private weak var presented: UIViewController?

  init(promise: Promise, host: UIViewController, window: UIWindow, releaseSession: @escaping () -> Void) {
    self.promise = promise
    self.host = host
    self.window = window
    self.releaseSession = releaseSession
  }
  func start(_ kind: Kind) {
    switch kind {
    case .signIn:
      let controller = ASAuthorizationController(authorizationRequests: [ASAuthorizationAppleIDProvider().createRequest()])
      controller.delegate = self
      controller.presentationContextProvider = self
      authorization = controller
      controller.performRequests()
    case .photo:
      var config = PHPickerConfiguration()
      config.filter = .livePhotos
      config.selectionLimit = 1
      let picker = PHPickerViewController(configuration: config)
      picker.delegate = self
      present(picker)
    case .wallet(let remote):
      guard PKAddPassesViewController.canAddPasses(), let type = UTType(filenameExtension: "pkpass") else {
        fail("Wallet is unavailable on this device."); return
      }
      if let remote {
        guard let url = URL(string: remote), url.scheme == "https", url.host != nil else { fail("A secure pass URL is required."); return }
        Task { [weak self] in
          do {
            let (data, response) = try await URLSession.shared.data(from: url)
            guard let response = response as? HTTPURLResponse, (200...299).contains(response.statusCode),
                  response.url?.scheme == "https", data.count <= 10_000_000 else { self?.fail("The pass is unavailable."); return }
            guard let self, self.promise != nil else { return }
            try self.presentPass(data)
          } catch { self?.fail("Wallet could not read the signed pass.") }
        }
        return
      }
      let picker = UIDocumentPickerViewController(forOpeningContentTypes: [type], asCopy: true)
      picker.delegate = self
      present(picker)
    }
  }
  private func present(_ controller: UIViewController) {
    guard let host, host.viewIfLoaded?.window != nil, host.presentedViewController == nil else {
      fail("The service presentation is unavailable."); return
    }
    presented = controller
    host.present(controller, animated: true)
    controller.presentationController?.delegate = self
  }
  func cancel() {
    authorization?.cancel()
    presented?.dismiss(animated: false)
    finish(nil)
  }
  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { window }
  func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
    guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else {
      fail("Apple did not return an account credential."); return
    }
    var result = ["user": credential.user]
    result["identityToken"] = credential.identityToken.flatMap { String(data: $0, encoding: .utf8) }
    result["authorizationCode"] = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) }
    finish(result)
  }
  func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
    if (error as? ASAuthorizationError)?.code == .canceled { finish(nil) }
    else { fail("Apple sign-in is unavailable.") }
  }
  func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
    picker.dismiss(animated: true)
    guard let provider = results.first?.itemProvider else { finish(nil); return }
    guard provider.canLoadObject(ofClass: PHLivePhoto.self) else { fail("The asset is not a Live Photo."); return }
    provider.loadObject(ofClass: PHLivePhoto.self) { [weak self] value, _ in
      DispatchQueue.main.async {
        guard let self, self.promise != nil else { return }
        guard let live = value as? PHLivePhoto else { self.fail("The Live Photo could not be loaded."); return }
        let id = UUID().uuidString
        PairedPhotoView.picked.setObject(live, forKey: id as NSString)
        self.finish(id)
      }
    }
  }
  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(false) }
  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    guard let url = urls.first else { finish(false); return }
    do {
      defer { try? FileManager.default.removeItem(at: url) }
      let data = try Data(contentsOf: url)
      let show = { [weak self] in
        do { try self?.presentPass(data) }
        catch { self?.fail("Wallet could not read the signed pass.") }
      }
      if let transition = controller.transitionCoordinator {
        transition.animate(alongsideTransition: nil) { _ in DispatchQueue.main.async { show() } }
      } else if controller.presentingViewController != nil {
        controller.dismiss(animated: true) { show() }
      } else { show() }
    } catch { fail("Wallet could not read the signed pass.") }
  }
  private func presentPass(_ data: Data) throws {
    let pass = try PKPass(data: data)
    guard let view = PKAddPassesViewController(pass: pass) else { fail("Wallet could not open this pass."); return }
    importedPass = pass
    view.delegate = self
    present(view)
  }
  func addPassesViewControllerDidFinish(_ controller: PKAddPassesViewController) {
    controller.dismiss(animated: true)
    finish(importedPass.map { PKPassLibrary().containsPass($0) } ?? false)
  }
  func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { finish(nil) }

  private func finish(_ value: Any?) {
    guard let pending = promise else { return }
    promise = nil
    pending.resolve(value)
    releaseSession()
  }
  private func fail(_ reason: String) {
    guard let pending = promise else { return }
    promise = nil
    pending.reject("ERR_SYSTEM_SERVICE", reason)
    releaseSession()
  }
}

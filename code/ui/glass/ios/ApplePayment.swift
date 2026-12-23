import PassKit

@MainActor
func setServiceButtonEnabled(_ control: UIControl, _ enabled: Bool) {
  control.isEnabled = enabled
  // PassKit leaves its button trait unchanged when UIControl is disabled.
  if enabled { control.accessibilityTraits.remove(.notEnabled) }
  else { control.accessibilityTraits.insert(.notEnabled) }
}

enum ApplePayment {
  static func networks(_ supported: [String]?) -> [PKPaymentNetwork] {
    let available = PKPaymentRequest.availableNetworks()
    guard let supported else { return available }
    let allowed = Set(supported.map { $0.lowercased() })
    return available.filter { allowed.contains($0.rawValue.lowercased()) }
  }

  static func request(_ input: [String: String], supportedNetworks: [String]? = nil) -> PKPaymentRequest? {
    let networks = networks(supportedNetworks)
    guard !networks.isEmpty else { return nil }
    guard let merchant = input["merchantIdentifier"], merchant.hasPrefix("merchant."), merchant.count > 9,
          let country = input["countryCode"], country.range(of: "^[A-Z]{2}$", options: .regularExpression) != nil,
          let currency = input["currencyCode"], currency.range(of: "^[A-Z]{3}$", options: .regularExpression) != nil,
          let label = input["label"], !label.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
          let amount = input["amount"], amount.count <= 24,
          amount.range(of: "^[0-9]+([.][0-9]{1,3})?$", options: .regularExpression) != nil else { return nil }
    let value = NSDecimalNumber(string: amount, locale: Locale(identifier: "en_US_POSIX"))
    guard value != .notANumber, value.compare(NSDecimalNumber.zero) == .orderedDescending else { return nil }
    let result = PKPaymentRequest()
    result.merchantIdentifier = merchant
    result.countryCode = country
    result.currencyCode = currency
    result.merchantCapabilities = .capability3DS
    result.supportedNetworks = networks
    result.paymentSummaryItems = [PKPaymentSummaryItem(label: label, amount: value)]
    return result
  }
}

/// The merchant and PassKit have independent deadlines. A second authorization
/// may arrive while JavaScript is still completing a timed-out first attempt.
/// Hold only the current, unexpired authorization and never transfer a decision
/// between tokens.
@MainActor
final class ApplePaymentAttempts {
  typealias Authorization = [String: String]
  typealias Delivery = (Authorization?) -> Void
  enum Outcome { case accepted, waiting, invalid }

  private struct Attempt {
    let id: String
    let payload: Authorization
    let answer: (PKPaymentAuthorizationResult) -> Void
  }

  private var active: Attempt?
  private var waiting: Delivery?
  private var closed = false
  private var deadline: DispatchWorkItem?
  private(set) var merchantID: String?

  init(deliver: @escaping Delivery) { waiting = deliver }

  func receive(transaction: String, data: String, answer: @escaping (PKPaymentAuthorizationResult) -> Void) {
    guard !closed, active == nil else {
      answer(.init(status: .failure, errors: nil))
      return
    }
    let id = UUID().uuidString
    active = Attempt(id: id, payload: [
      "authorizationID": id, "transactionIdentifier": transaction, "paymentData": data
    ], answer: answer)
    let timeout = DispatchWorkItem { [weak self] in self?.expire(id) }
    deadline = timeout
    DispatchQueue.main.asyncAfter(deadline: .now() + 28, execute: timeout)
    deliverIfReady()
  }

  private func deliverIfReady() {
    guard let active, let waiting else { return }
    self.waiting = nil
    merchantID = active.id
    waiting(active.payload)
  }

  func expire(_ id: String) {
    guard active?.id == id else { return }
    answer(.failure)
  }

  private func answer(_ status: PKPaymentAuthorizationStatus) {
    deadline?.cancel()
    deadline = nil
    let pending = active
    active = nil
    pending?.answer(.init(status: status, errors: nil))
  }

  func finish(_ id: String, accepted: Bool, retry: @escaping Delivery) -> Outcome {
    guard !closed, merchantID == id else { return .invalid }
    merchantID = nil
    if active?.id == id && accepted {
      closed = true
      answer(.success)
      return .accepted
    }
    waiting = retry
    if active?.id == id { answer(.failure) }
    // A completed deadline may already have made room for another card.
    deliverIfReady()
    return .waiting
  }

  func cancel() {
    closed = true
    merchantID = nil
    answer(.failure)
    let pending = waiting
    waiting = nil
    pending?(nil)
  }
}

@MainActor
final class ApplePaymentSession: NSObject, @preconcurrency PKPaymentAuthorizationControllerDelegate {
  let attempts: ApplePaymentAttempts
  private let controller: PKPaymentAuthorizationController
  private let window: UIWindow
  private var released: (() -> Void)?

  init(request: PKPaymentRequest, window: UIWindow, authorization: @escaping ApplePaymentAttempts.Delivery,
       released: @escaping () -> Void) {
    self.window = window
    self.attempts = ApplePaymentAttempts(deliver: authorization)
    self.released = released
    controller = PKPaymentAuthorizationController(paymentRequest: request)
    super.init()
    controller.delegate = self
  }

  func present() {
    controller.present { [weak self] showing in
      if !showing { DispatchQueue.main.async { self?.close() } }
    }
  }

  func presentationWindow(for controller: PKPaymentAuthorizationController) -> UIWindow? { window }

  func paymentAuthorizationController(_ controller: PKPaymentAuthorizationController, didAuthorizePayment payment: PKPayment,
                                      handler completion: @escaping (PKPaymentAuthorizationResult) -> Void) {
    attempts.receive(transaction: payment.token.transactionIdentifier,
                     data: payment.token.paymentData.base64EncodedString(), answer: completion)
  }

  func paymentAuthorizationControllerDidFinish(_ controller: PKPaymentAuthorizationController) { close() }

  func close() {
    guard let done = released else { return }
    released = nil
    attempts.cancel()
    controller.dismiss { done() }
  }
}

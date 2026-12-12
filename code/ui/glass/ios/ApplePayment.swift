import PassKit

@MainActor
func setServiceButtonEnabled(_ control: UIControl, _ enabled: Bool) {
  control.isEnabled = enabled
  // PassKit leaves its button trait unchanged when UIControl is disabled.
  if enabled { control.accessibilityTraits.remove(.notEnabled) }
  else { control.accessibilityTraits.insert(.notEnabled) }
  control.alpha = enabled ? 1 : 0.55
}

enum ApplePayment {
  static let networks: [PKPaymentNetwork] = [.amex, .masterCard, .visa, .discover]

  static func request(_ input: [String: String]) -> PKPaymentRequest? {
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

@MainActor
final class ApplePaymentSession: NSObject, @preconcurrency PKPaymentAuthorizationControllerDelegate {
  let id = UUID().uuidString
  private let controller: PKPaymentAuthorizationController
  private let window: UIWindow
  private var authorization: (([String: String]?) -> Void)?
  private var respond: ((PKPaymentAuthorizationResult) -> Void)?
  private var released: (() -> Void)?
  private var deadline: DispatchWorkItem?

  init(request: PKPaymentRequest, window: UIWindow, authorization: @escaping ([String: String]?) -> Void, released: @escaping () -> Void) {
    self.window = window
    self.authorization = authorization
    self.released = released
    controller = PKPaymentAuthorizationController(paymentRequest: request)
    super.init()
    controller.delegate = self
  }
  func present() { controller.present { [weak self] showing in if !showing { DispatchQueue.main.async { self?.close() } } } }
  func presentationWindow(for controller: PKPaymentAuthorizationController) -> UIWindow? { window }

  func paymentAuthorizationController(_ controller: PKPaymentAuthorizationController, didAuthorizePayment payment: PKPayment, handler completion: @escaping (PKPaymentAuthorizationResult) -> Void) {
    guard let deliver = authorization else { completion(PKPaymentAuthorizationResult(status: .failure, errors: nil)); return }
    authorization = nil
    respond = completion
    deliver(["authorizationID": id, "transactionIdentifier": payment.token.transactionIdentifier, "paymentData": payment.token.paymentData.base64EncodedString()])
    let timeout = DispatchWorkItem { [weak self] in _ = self?.complete(false) }
    deadline = timeout
    DispatchQueue.main.asyncAfter(deadline: .now() + 28, execute: timeout)
  }

  @discardableResult func complete(_ accepted: Bool) -> Bool {
    guard let completion = respond else { return false }
    respond = nil
    deadline?.cancel()
    completion(PKPaymentAuthorizationResult(status: accepted ? .success : .failure, errors: nil))
    if !accepted { close() }
    return true
  }
  func paymentAuthorizationControllerDidFinish(_ controller: PKPaymentAuthorizationController) { close() }

  func close() {
    deadline?.cancel()
    respond?(PKPaymentAuthorizationResult(status: .failure, errors: nil))
    respond = nil
    authorization?(nil)
    authorization = nil
    guard let done = released else { return }
    released = nil
    controller.dismiss { done() }
  }
}

import Foundation
import PassKit

@main
struct ApplePaymentTests {
  @MainActor static func main() {
    checkRetries()
    let button = PKPaymentButton(paymentButtonType: .plain, paymentButtonStyle: .black)
    setServiceButtonEnabled(button, false)
    precondition(button.alpha == 1)
    precondition(!button.isEnabled && button.accessibilityTraits.contains(.notEnabled))
    setServiceButtonEnabled(button, true)
    precondition(button.isEnabled && !button.accessibilityTraits.contains(.notEnabled))
    precondition(button.accessibilityTraits.contains(.button))
    print("The payment control exposes disabled and enabled states to accessibility.")
    let sale = ["merchantIdentifier": "merchant.example.test", "countryCode": "IN", "currencyCode": "INR", "label": "Sample venue", "amount": "560.15"]
    guard let request = ApplePayment.request(sale) else { fatalError("Valid purchase rejected") }
    precondition(request.merchantIdentifier == sale["merchantIdentifier"])
    precondition(request.countryCode == "IN" && request.currencyCode == "INR")
    precondition(request.paymentSummaryItems.count == 1)
    precondition(request.paymentSummaryItems[0].amount == NSDecimalNumber(string: "560.15"))
    precondition(request.paymentSummaryItems[0].label == "Sample venue")
    precondition(request.merchantCapabilities.contains(.capability3DS))
    precondition(request.supportedNetworks.contains(.visa))
    precondition(ApplePayment.request(sale, supportedNetworks: ["visa"])?.supportedNetworks == [.visa])
    precondition(ApplePayment.request(sale, supportedNetworks: ["unsupported"]) == nil)
    precondition(ApplePayment.request(sale, supportedNetworks: []) == nil)
    for (key,value) in [("amount", "0"), ("amount", "-1"), ("amount", "NaN"), ("amount", "1e2"), ("amount", "3.45678"),
                        ("countryCode", "India"), ("currencyCode", "inr"), ("merchantIdentifier", "example"), ("label", " ")] {
      var invalid = sale
      invalid[key] = value
      precondition(ApplePayment.request(invalid) == nil)
    }
    print("PassKit received the expected merchant, currency, exact decimal amount, network and total. Nine invalid requests were rejected.")
  }

  @MainActor private static func checkRetries() {
    for timeout in [false, true] {
      for nextArrivesFirst in [false, true] where timeout || !nextArrivesFirst {
        var tokens: [[String: String]] = []
        var statuses: [PKPaymentAuthorizationStatus] = []
        let deliver: ApplePaymentAttempts.Delivery = { if let payload = $0 { tokens.append(payload) } }
        let attempts = ApplePaymentAttempts(deliver: deliver)
        let reply: (PKPaymentAuthorizationResult) -> Void = { statuses.append($0.status) }
        attempts.receive(transaction: "first", data: "one", answer: reply)
        let first = tokens[0]["authorizationID"]!
        if timeout { attempts.expire(first) }
        if nextArrivesFirst {
          attempts.receive(transaction: "retry", data: "two", answer: reply)
          precondition(tokens.count == 1 && statuses == [.failure])
        }
        // A late merchant result must never authorize a different card.
        precondition(attempts.finish(first, accepted: timeout, retry: deliver) == .waiting)
        if !nextArrivesFirst { attempts.receive(transaction: "retry", data: "two", answer: reply) }
        let next = tokens[1]["authorizationID"]!
        precondition(first != next && tokens[1]["transactionIdentifier"] == "retry")
        attempts.expire(first)
        precondition(attempts.finish(first, accepted: true, retry: deliver) == .invalid)
        precondition(statuses == [.failure])
        precondition(attempts.finish(next, accepted: true, retry: deliver) == .accepted)
        attempts.cancel()
        precondition(statuses == [.failure, .success])
      }
    }
    var cancelled = 0
    let session = ApplePaymentAttempts { value in if value == nil { cancelled += 1 } }
    session.cancel()
    session.cancel()
    precondition(cancelled == 1)
    print("PassKit declines, early and late retries after timeout, stale tokens and cancellation passed.")
  }
}

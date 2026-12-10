import Foundation
import PassKit

@main
struct ApplePaymentTests {
  @MainActor static func main() {
    let button = PKPaymentButton(paymentButtonType: .plain, paymentButtonStyle: .black)
    setServiceButtonEnabled(button, false)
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
    for (key,value) in [("amount", "0"), ("amount", "-1"), ("amount", "NaN"), ("amount", "1e2"), ("amount", "3.45678"),
                        ("countryCode", "India"), ("currencyCode", "inr"), ("merchantIdentifier", "example"), ("label", " ")] {
      var invalid = sale
      invalid[key] = value
      precondition(ApplePayment.request(invalid) == nil)
    }
    print("PassKit received the expected merchant, currency, exact decimal amount, network and total. Nine invalid requests were rejected.")
  }
}

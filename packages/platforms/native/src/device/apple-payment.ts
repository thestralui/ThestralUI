export type ApplePaymentRequest = {
  merchantIdentifier: string
  supportedNetworks?: readonly string[]
  countryCode: string
  currencyCode: string
  label: string
  /** Decimal amount in major units. */
  amount: string
}

export type ApplePaymentAuthorization = {
  transactionIdentifier: string
  /** PassKit's encrypted payment data, encoded in base64 for the merchant processor. */
  paymentData: string
}

type Authorization = ApplePaymentAuthorization & { authorizationID: string }

export async function settleApplePayment(
  host:
    | {
        startPayment: (request: ApplePaymentRequest) => Promise<Authorization | null>
        cancelPayment?: (id: string) => Promise<void>
        finishPayment: (id: string, accepted: boolean) => Promise<boolean | Authorization>
      }
    | undefined,
  request: ApplePaymentRequest,
  process: (payment: ApplePaymentAuthorization) => Promise<boolean>
) {
  if (!host) return false
  let authorization = await host.startPayment(request)
  // PassKit can issue a new authorization after a decline without closing the sheet.
  while (authorization) {
    const { authorizationID, transactionIdentifier, paymentData } = authorization
    let accepted: boolean
    try {
      accepted = (await process({ transactionIdentifier, paymentData })) === true
    } catch (error) {
      if (host.cancelPayment) await host.cancelPayment(authorizationID)
      else await host.finishPayment(authorizationID, false)
      throw error
    }
    const result = await host.finishPayment(authorizationID, accepted)
    if (typeof result === 'boolean') return accepted && result
    authorization = result
  }
  return false
}

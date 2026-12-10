import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes'

export async function settleApplePayment(
  host:
    | {
        startPayment: (
          request: ApplePaymentRequest
        ) => Promise<(ApplePaymentAuthorization & { authorizationID: string }) | null>
        finishPayment: (id: string, accepted: boolean) => Promise<boolean>
      }
    | undefined,
  request: ApplePaymentRequest,
  process: (payment: ApplePaymentAuthorization) => Promise<boolean>
) {
  const authorization = await host?.startPayment(request)
  if (!host || !authorization) return false
  let accepted = false
  try {
    accepted =
      (await process({
        transactionIdentifier: authorization.transactionIdentifier,
        paymentData: authorization.paymentData,
      })) === true
  } finally {
    await host.finishPayment(authorization.authorizationID, accepted)
  }
  return accepted
}

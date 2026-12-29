import type { ApplePaymentRequest, ApplePaymentAuthorization } from './apple-payment'

type Authorization = ApplePaymentAuthorization & { authorizationID: string }
type Services = {
  startPayment(request: ApplePaymentRequest): Promise<Authorization | null>
  cancelPayment?(id: string): Promise<void>
  finishPayment(id: string, accepted: boolean): Promise<boolean | Authorization>
  signIn(): Promise<{
    user: string
    authorizationCode?: string
    identityToken?: string
  } | null>
  addPass(url: string | null): Promise<boolean>
  choosePhoto(): Promise<string | null>
  canPay(networks: readonly string[] | null): boolean
}

export let createSystemServices: (services: () => Services | undefined) => {
  signInWithApple: Services['signIn']
  addWalletPass: (signedPassURL?: string) => Promise<boolean>
  chooseLivePhoto: () => Promise<string | null>
  canMakeApplePayment: (supportedNetworks?: readonly string[]) => boolean
  authorizeApplePayment: (
    request: ApplePaymentRequest,
    process: (payment: ApplePaymentAuthorization) => Promise<boolean>
  ) => Promise<boolean>
}

export function bindDeviceServices(host: {
  createSystemServices: typeof createSystemServices
}) {
  ;({ createSystemServices } = host)
}

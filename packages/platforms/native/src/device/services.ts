import {
  settleApplePayment,
  type ApplePaymentRequest,
  type ApplePaymentAuthorization,
} from './apple-payment'

type Services = NonNullable<Parameters<typeof settleApplePayment>[0]> & {
  signIn(): Promise<{
    user: string
    authorizationCode?: string
    identityToken?: string
  } | null>
  addPass(url: string | null): Promise<boolean>
  choosePhoto(): Promise<string | null>
  canPay(networks: readonly string[] | null): boolean
}

export function createSystemServices(services: () => Services | undefined) {
  async function signInWithApple(): Promise<{
    user: string
    authorizationCode?: string
    identityToken?: string
  } | null> {
    return (await services()?.signIn()) ?? null
  }

  async function addWalletPass(signedPassURL?: string): Promise<boolean> {
    return (await services()?.addPass(signedPassURL ?? null)) ?? false
  }

  async function chooseLivePhoto(): Promise<string | null> {
    return (await services()?.choosePhoto()) ?? null
  }

  function canMakeApplePayment(supportedNetworks?: readonly string[]): boolean {
    return services()?.canPay(supportedNetworks ?? null) ?? false
  }

  function authorizeApplePayment(
    request: ApplePaymentRequest,
    process: (payment: ApplePaymentAuthorization) => Promise<boolean>
  ) {
    return settleApplePayment(services(), request, process)
  }

  return {
    signInWithApple,
    addWalletPass,
    chooseLivePhoto,
    canMakeApplePayment,
    authorizeApplePayment,
  }
}

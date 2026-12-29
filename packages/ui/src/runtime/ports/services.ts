export let signInWithApple: () => Promise<{
  user: string
  authorizationCode?: string
  identityToken?: string
} | null>

export let addWalletPass: (signedPassURL?: string) => Promise<boolean>

export let chooseLivePhoto: () => Promise<string | null>

export let canMakeApplePayment: (supportedNetworks?: readonly string[]) => boolean

export let authorizeApplePayment: <Payment, Authorization>(
  request: Payment,
  process: (payment: Authorization) => Promise<boolean>
) => Promise<boolean>

export function bindServices(host: {
  signInWithApple: typeof signInWithApple
  addWalletPass: typeof addWalletPass
  chooseLivePhoto: typeof chooseLivePhoto
  canMakeApplePayment: typeof canMakeApplePayment
  authorizeApplePayment: typeof authorizeApplePayment
}) {
  ;({
    signInWithApple,
    addWalletPass,
    chooseLivePhoto,
    canMakeApplePayment,
    authorizeApplePayment,
  } = host)
}

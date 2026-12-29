export function signInWithApple(): Promise<{
  user: string
  authorizationCode?: string
  identityToken?: string
} | null>
export function addWalletPass(signedPassURL?: string): Promise<boolean>
export function chooseLivePhoto(): Promise<string | null>
export function canMakeApplePayment(supportedNetworks?: readonly string[]): boolean
export function authorizeApplePayment<Payment, Authorization>(
  request: Payment,
  process: (payment: Authorization) => Promise<boolean>
): Promise<boolean>

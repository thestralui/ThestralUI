export async function signInWithApple(): Promise<{
  user: string
  authorizationCode?: string
  identityToken?: string
} | null> {
  return null
}

export async function addWalletPass(_signedPassURL?: string): Promise<boolean> {
  return false
}

export async function chooseLivePhoto(): Promise<string | null> {
  return null
}

export function canMakeApplePayment(_supportedNetworks?: readonly string[]): boolean {
  return false
}

export async function authorizeApplePayment<Request, Authorization>(
  _request: Request,
  _process: (payment: Authorization) => Promise<boolean>
) {
  return false
}

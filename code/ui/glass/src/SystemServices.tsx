import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes'
import type { LivePhotoProps, SystemServiceButtonProps } from './systemServiceTypes'

export { PortableMap as Map } from './PortableMap'

export function SystemServiceButton({ fallback }: SystemServiceButtonProps) {
  return <>{fallback}</>
}

export function LivePhoto({ poster }: LivePhotoProps) {
  return <>{poster}</>
}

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

export async function authorizeApplePayment(
  _request: ApplePaymentRequest,
  _process: (payment: ApplePaymentAuthorization) => Promise<boolean>
) {
  return false
}

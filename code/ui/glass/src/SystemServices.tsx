import { authorizeApplePayment as unavailable } from './deviceServices'
import type {
  ApplePaymentRequest,
  ApplePaymentAuthorization,
  LivePhotoProps,
  SystemServiceButtonProps,
} from './systemServiceTypes'

export { PortableMap as Map } from './PortableMap'

export function SystemServiceButton({ fallback }: SystemServiceButtonProps) {
  return <>{fallback}</>
}

export function LivePhoto({ poster }: LivePhotoProps) {
  return <>{poster}</>
}

export {
  signInWithApple,
  addWalletPass,
  chooseLivePhoto,
  canMakeApplePayment,
} from './deviceServices'
export const authorizeApplePayment = unavailable<
  ApplePaymentRequest,
  ApplePaymentAuthorization
>

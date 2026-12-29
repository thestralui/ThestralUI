import { authorizeApplePayment as unavailable } from '../../../runtime/ports/services'
import type {
  ApplePaymentRequest,
  ApplePaymentAuthorization,
  SystemServiceButtonProps,
} from './system-service-types'

export { PortableMap as Map } from '../../media/map/portable-map'

export function SystemServiceButton({ fallback }: SystemServiceButtonProps) {
  return <>{fallback}</>
}

export { LivePhoto } from '../../media/live-photo/live-photo.parts'
export {
  signInWithApple,
  addWalletPass,
  chooseLivePhoto,
  canMakeApplePayment,
} from '../../../runtime/ports/services'
export const authorizeApplePayment = unavailable<
  ApplePaymentRequest,
  ApplePaymentAuthorization
>

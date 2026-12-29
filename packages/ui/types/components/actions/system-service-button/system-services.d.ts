import type { ApplePaymentRequest, ApplePaymentAuthorization, SystemServiceButtonProps } from './system-service-types.js';
export { PortableMap as Map } from '../../media/map/portable-map.js';
export declare function SystemServiceButton({ fallback }: SystemServiceButtonProps): import("react").JSX.Element;
export { LivePhoto } from '../../media/live-photo/live-photo.parts.js';
export { signInWithApple, addWalletPass, chooseLivePhoto, canMakeApplePayment, } from './unavailable.js';
export declare const authorizeApplePayment: (_request: ApplePaymentRequest, _process: (payment: ApplePaymentAuthorization) => Promise<boolean>) => Promise<boolean>;
//# sourceMappingURL=system-services.d.ts.map
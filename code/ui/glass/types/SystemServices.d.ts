import type { ApplePaymentRequest, ApplePaymentAuthorization, LivePhotoProps, SystemServiceButtonProps } from './systemServiceTypes.js';
export { PortableMap as Map } from './PortableMap.js';
export declare function SystemServiceButton({ fallback }: SystemServiceButtonProps): import("react").JSX.Element;
export declare function LivePhoto({ poster }: LivePhotoProps): import("react").JSX.Element;
export { signInWithApple, addWalletPass, chooseLivePhoto, canMakeApplePayment, } from './deviceServices.js';
export declare const authorizeApplePayment: (_request: ApplePaymentRequest, _process: (payment: ApplePaymentAuthorization) => Promise<boolean>) => Promise<boolean>;
//# sourceMappingURL=SystemServices.d.ts.map
import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes.js';
import type { LivePhotoProps, SystemServiceButtonProps } from './systemServiceTypes.js';
export { PortableMap as Map } from './PortableMap.js';
export declare function SystemServiceButton({ fallback }: SystemServiceButtonProps): import("react").JSX.Element;
export declare function LivePhoto({ poster }: LivePhotoProps): import("react").JSX.Element;
export declare function signInWithApple(): Promise<{
    user: string;
    authorizationCode?: string;
    identityToken?: string;
} | null>;
export declare function addWalletPass(_signedPassURL?: string): Promise<boolean>;
export declare function chooseLivePhoto(): Promise<string | null>;
export declare function canMakeApplePayment(_supportedNetworks?: readonly string[]): boolean;
export declare function authorizeApplePayment(_request: ApplePaymentRequest, _process: (payment: ApplePaymentAuthorization) => Promise<boolean>): Promise<boolean>;
//# sourceMappingURL=SystemServices.d.ts.map
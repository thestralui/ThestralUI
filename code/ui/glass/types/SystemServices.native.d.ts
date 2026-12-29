import type { SystemServiceButtonProps } from './systemServiceTypes.js';
export { Map } from './systemMap.native.js';
export { LivePhoto } from './livePhoto.native.js';
export declare function SystemServiceButton({ kind, testID, onPress, disabled, style, }: SystemServiceButtonProps): import("react").JSX.Element;
export declare const signInWithApple: () => Promise<{
    user: string;
    authorizationCode?: string;
    identityToken?: string;
} | null>, addWalletPass: (signedPassURL?: string) => Promise<boolean>, chooseLivePhoto: () => Promise<string | null>, canMakeApplePayment: (supportedNetworks?: readonly string[]) => boolean, authorizeApplePayment: (request: import("./applePayment.js").ApplePaymentRequest, process: (payment: import("./applePayment.js").ApplePaymentAuthorization) => Promise<boolean>) => Promise<boolean>;
//# sourceMappingURL=SystemServices.native.d.ts.map
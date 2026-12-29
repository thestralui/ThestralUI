import type { LivePhotoProps, MapProps, SystemServiceButtonProps } from './systemServiceTypes.js';
export declare function SystemServiceButton({ kind, testID, onPress, disabled, style, }: SystemServiceButtonProps): import("react").JSX.Element;
export declare function Map(props: MapProps): import("react").JSX.Element;
export declare function LivePhoto({ source, label, height, testID, poster, onLoad, }: LivePhotoProps): import("react").JSX.Element | null;
export declare const signInWithApple: () => Promise<{
    user: string;
    authorizationCode?: string;
    identityToken?: string;
} | null>, addWalletPass: (signedPassURL?: string) => Promise<boolean>, chooseLivePhoto: () => Promise<string | null>, canMakeApplePayment: (supportedNetworks?: readonly string[]) => boolean, authorizeApplePayment: (request: import("./applePayment.js").ApplePaymentRequest, process: (payment: import("./applePayment.js").ApplePaymentAuthorization) => Promise<boolean>) => Promise<boolean>;
//# sourceMappingURL=SystemServices.native.d.ts.map
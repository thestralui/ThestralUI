import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes.js';
import type { LivePhotoProps, MapProps, SystemServiceButtonProps } from './systemServiceTypes.js';
export declare function SystemServiceButton({ kind, testID, onPress, disabled, fallback, }: SystemServiceButtonProps): import("react").JSX.Element;
export declare function Map(props: MapProps): import("react").JSX.Element;
export declare function LivePhoto({ source, label, height, testID, poster, onLoad, }: LivePhotoProps): import("react").JSX.Element;
export declare function signInWithApple(): Promise<{
    user: string;
    authorizationCode?: string;
    identityToken?: string;
} | null>;
export declare function addWalletPass(signedPassURL?: string): Promise<boolean>;
export declare function chooseLivePhoto(): Promise<string | null>;
export declare function canMakeApplePayment(): boolean;
export declare function authorizeApplePayment(request: ApplePaymentRequest, process: (payment: ApplePaymentAuthorization) => Promise<boolean>): Promise<boolean>;
//# sourceMappingURL=SystemServices.native.d.ts.map
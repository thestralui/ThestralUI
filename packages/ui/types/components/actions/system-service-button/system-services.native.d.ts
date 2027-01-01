import { createSystemServices } from '../../../runtime/ports/device-services.js';
import type { SystemServiceButtonProps } from './system-service-types.js';
export declare const Map: (props: import("./system-service-types.js").MapProps) => import("react").JSX.Element;
export declare const LivePhoto: ({ source, label, height, testID, poster, onLoad, }: import("./system-service-types.js").LivePhotoProps) => import("react").JSX.Element | null;
export declare function SystemServiceButton({ kind, fallback, testID, onPress, disabled, style, }: SystemServiceButtonProps): import("react").JSX.Element;
type Handlers = ReturnType<typeof createSystemServices>;
export declare const signInWithApple: Handlers['signInWithApple'];
export declare const addWalletPass: Handlers['addWalletPass'];
export declare const chooseLivePhoto: Handlers['chooseLivePhoto'];
export declare const canMakeApplePayment: Handlers['canMakeApplePayment'];
export declare const authorizeApplePayment: Handlers['authorizeApplePayment'];
export {};
//# sourceMappingURL=system-services.native.d.ts.map